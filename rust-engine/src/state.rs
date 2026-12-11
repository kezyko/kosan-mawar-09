//! Hybrid Rust WASM engine for Kosan Mawar Kamar 09 (v3.1.0 — 5 Acts, 6 Endings, 4 Minigames).
//! Reads 100% of dialogue, appsData, passcodes (1409/7709/9809), and endings directly from encrypted story.enc.

use crate::crypto::{decrypt_story_blob, seal_save_token, unseal_save_token};
use crate::json::{parse_json, Json};
use std::collections::{BTreeMap, BTreeSet};

#[derive(Clone, Debug)]
struct PushNotif {
    id: String,
    app: String,
    thread_id: Option<String>,
    title: String,
    body: String,
    time: String,
}

impl PushNotif {
    fn to_json(&self) -> Json {
        let mut m = BTreeMap::new();
        m.insert("id".into(), Json::Str(self.id.clone()));
        m.insert("app".into(), Json::Str(self.app.clone()));
        if let Some(tid) = &self.thread_id {
            m.insert("threadId".into(), Json::Str(tid.clone()));
        }
        m.insert("title".into(), Json::Str(self.title.clone()));
        m.insert("body".into(), Json::Str(self.body.clone()));
        m.insert("time".into(), Json::Str(self.time.clone()));
        Json::Object(m)
    }
}

#[derive(Clone, Debug)]
struct ChatMsg {
    id: String,
    thread_id: String,
    sender: String,
    text: String,
    time: String,
    glitch: bool,
}

impl ChatMsg {
    fn to_json(&self) -> Json {
        let mut m = BTreeMap::new();
        m.insert("id".into(), Json::Str(self.id.clone()));
        m.insert("threadId".into(), Json::Str(self.thread_id.clone()));
        m.insert("sender".into(), Json::Str(self.sender.clone()));
        m.insert("text".into(), Json::Str(self.text.clone()));
        m.insert("time".into(), Json::Str(self.time.clone()));
        m.insert("glitch".into(), Json::Bool(self.glitch));
        Json::Object(m)
    }

    fn from_json(v: &Json) -> Option<Self> {
        Some(Self {
            id: v.get_str("id")?.to_string(),
            thread_id: v.get_str("threadId")?.to_string(),
            sender: v.get_str("sender")?.to_string(),
            text: v.get_str("text")?.to_string(),
            time: v.get_str("time").unwrap_or("").to_string(),
            glitch: v.get_bool("glitch").unwrap_or(false),
        })
    }
}

pub struct GameEngine {
    story: Option<Json>,
    unlocked_phone: bool,
    act: i32,
    time: String,
    battery: i32,
    stats: BTreeMap<String, i32>,
    flags: BTreeMap<String, bool>,
    unlocked_apps: BTreeSet<String>,
    unread_threads: BTreeSet<String>,
    messages: Vec<ChatMsg>,
    pending_notifs: Vec<PushNotif>,
    active_ending: Option<String>,
    unlocked_endings: BTreeSet<String>,
    current_bgm: Option<String>,
    last_sfx: Option<String>,
    last_fx: Option<String>,
    seq: u32,
}

impl GameEngine {
    pub fn new() -> Self {
        Self {
            story: None,
            unlocked_phone: false,
            act: 1,
            time: "21:15".into(),
            battery: 38,
            stats: BTreeMap::new(),
            flags: BTreeMap::new(),
            unlocked_apps: BTreeSet::new(),
            unread_threads: BTreeSet::new(),
            messages: Vec::new(),
            pending_notifs: Vec::new(),
            active_ending: None,
            unlocked_endings: BTreeSet::new(),
            current_bgm: None,
            last_sfx: None,
            last_fx: None,
            seq: 1,
        }
    }

    pub fn load_encrypted_story(&mut self, blob: &[u8]) -> Result<String, String> {
        let plaintext = decrypt_story_blob(blob).map_err(|e| e.to_string())?;
        let text = std::str::from_utf8(&plaintext).map_err(|_| "Story UTF-8 invalid".to_string())?;
        let parsed = parse_json(text)?;
        self.story = Some(parsed);
        self.init_state(false)?;
        Ok(self.build_view_json())
    }

    fn init_state(&mut self, keep_endings: bool) -> Result<(), String> {
        let story = self.story.as_ref().ok_or("Story not loaded")?.clone();
        let kept = if keep_endings {
            self.unlocked_endings.clone()
        } else {
            BTreeSet::new()
        };

        self.unlocked_phone = false;
        self.act = 1;
        self.time = "21:15".into();
        self.battery = 38;
        self.stats.clear();
        self.flags.clear();
        self.unlocked_apps.clear();
        self.unread_threads.clear();
        self.messages.clear();
        self.pending_notifs.clear();
        self.active_ending = None;
        self.unlocked_endings = kept;
        self.current_bgm = Some("assets/audio/bgm_ambient_night.mp3".into());
        self.last_sfx = None;
        self.last_fx = None;
        self.seq = 1;

        if let Some(init) = story.get("initialState") {
            self.time = init.get_str("time").unwrap_or("21:15").to_string();
            self.battery = init.get_i64("battery").unwrap_or(38) as i32;
            if let Some(stats) = init.get("stats").and_then(|v| v.as_object()) {
                for (k, v) in stats {
                    if let Some(n) = v.as_i64() {
                        self.stats.insert(k.clone(), n as i32);
                    }
                }
            }
            if let Some(flags) = init.get("flags").and_then(|v| v.as_object()) {
                for (k, v) in flags {
                    if let Some(b) = v.as_bool() {
                        self.flags.insert(k.clone(), b);
                    }
                }
            }
            if let Some(apps) = init.get("unlockedApps").and_then(|v| v.as_array()) {
                for a in apps {
                    if let Some(s) = a.as_str() {
                        self.unlocked_apps.insert(s.to_string());
                    }
                }
            }
        }
        self.unlocked_apps.insert("notes".into());

        // Seed Grup Kosan Mawar from v3.1.0 appsData.groupChatHistory
        if let Some(hist) = story
            .get("appsData")
            .and_then(|a| a.get("groupChatHistory"))
            .and_then(|v| v.as_array())
        {
            for item in hist {
                let sender = item.get_str("sender").unwrap_or("system");
                let time = item.get_str("time").unwrap_or("21:00");
                let text = item.get_str("text").unwrap_or("");
                if !text.is_empty() {
                    self.push_msg("group", sender, text, time, false);
                }
            }
        }

        // Seed ONLY Grup Kosan Mawar at start (v3.3.0 Chain-Reaction: n_102_b1_group_start)!
        // Dinda, Riko, Mbak Sari, Bu Ratna, and Unknown unlock progressively via chain-reaction triggers.
        self.push_node_bubbles(&story, "group", "bu_kos", "n_102_b1_group_start", "21:17", false);
        self.unread_threads.insert("group".into());

        Ok(())
    }

    /// Splits a story node's `bubbles` array OR long sentence text into natural short chat bubbles.
    fn push_node_bubbles(
        &mut self,
        story: &Json,
        thread_id: &str,
        sender: &str,
        node_id: &str,
        time: &str,
        glitch: bool,
    ) {
        if let Some(node) = story.get("nodes").and_then(|n| n.get(node_id)) {
            if let Some(arr) = node.get("bubbles").and_then(|v| v.as_array()) {
                for b in arr {
                    if let Some(s) = b.as_str() {
                        self.push_msg(thread_id, sender, s, time, glitch);
                    }
                }
                return;
            }
        }
        let Some(full) = self.node_text(story, node_id) else {
            return;
        };
        for chunk in split_into_chat_bubbles(&full) {
            self.push_msg(thread_id, sender, &chunk, time, glitch);
        }
    }

    fn node_text(&self, story: &Json, node_id: &str) -> Option<String> {
        let s = story.get("nodes")?.get(node_id)?.get_str("text")?;
        if s.trim().is_empty() {
            None
        } else {
            Some(s.to_string())
        }
    }

    fn flag(&self, key: &str) -> bool {
        *self.flags.get(key).unwrap_or(&false)
    }

    fn set_flag(&mut self, key: &str, val: bool) {
        self.flags.insert(key.to_string(), val);
    }

    fn stat(&self, key: &str) -> i32 {
        *self.stats.get(key).unwrap_or(&0)
    }

    fn add_stat(&mut self, key: &str, delta: i32) {
        let mut next = self.stat(key) + delta;
        if key == "sanity" {
            next = next.clamp(0, 100);
        }
        self.stats.insert(key.to_string(), next);
    }

    fn push_msg(&mut self, thread_id: &str, sender: &str, text: &str, time: &str, glitch: bool) {
        if text.trim().is_empty() {
            return;
        }
        let id = format!("msg-{}", self.seq);
        self.seq += 1;
        self.messages.push(ChatMsg {
            id,
            thread_id: thread_id.into(),
            sender: sender.into(),
            text: text.into(),
            time: time.into(),
            glitch,
        });
    }

    fn push_notif(&mut self, app: &str, thread_id: Option<&str>, title: &str, body: &str, time: &str) {
        if body.trim().is_empty() {
            return;
        }
        let id = format!("notif-{}", self.seq);
        self.seq += 1;
        self.pending_notifs.push(PushNotif {
            id,
            app: app.into(),
            thread_id: thread_id.map(|s| s.to_string()),
            title: title.into(),
            body: body.into(),
            time: time.into(),
        });
    }

    pub fn unlock_phone(&mut self) -> Result<String, String> {
        let story = self.story.as_ref().ok_or("Story not loaded")?.clone();
        if !self.unlocked_phone {
            self.unlocked_phone = true;
            self.time = "21:17".into();
            if let Some(grp_ping) = self.node_text(&story, "n_102_b1_group_start") {
                self.push_notif("messages", Some("group"), "Grup Kosan Mawar", &grp_ping, "21:17");
            }
        }
        Ok(self.build_view_json())
    }

    pub fn app_event(&mut self, event: &str) -> Result<String, String> {
        let story = self.story.as_ref().ok_or("Story not loaded")?.clone();
        self.last_sfx = None;
        self.last_fx = None;

        match event {
            e if e.starts_with("read_thread:") => {
                let tid = &e["read_thread:".len()..];
                self.unread_threads.remove(tid);
                if tid == "sari" && !self.flag("replied_sari_b1") {
                    self.set_flag("replied_sari_b1", true);
                    self.add_stat("trust_sari", 2);
                }
            }
            "inspect:calendar" => {
                if !self.flag("checked_calendar") {
                    self.set_flag("checked_calendar", true);
                    self.add_stat("clues_found", 1);
                    self.add_stat("sanity", -5);
                    if self.act == 1 {
                        self.time = "21:55".into();
                    }
                    self.check_milestones(&story);
                }
            }
            "inspect:reminders" => {
                if !self.flag("checked_reminders") {
                    self.set_flag("checked_reminders", true);
                    self.check_milestones(&story);
                }
            }
            "inspect:photo_jimat" => {
                if !self.flag("found_photo_jimat") {
                    self.set_flag("found_photo_jimat", true);
                    self.add_stat("clues_found", 1);
                    self.add_stat("sanity", -10);
                    self.last_sfx = Some("assets/audio/sfx_heartbeat.mp3".into());
                    self.last_fx = Some("vibrate".into());
                }
            }
            "minigame:photo_solved" => {
                if !self.flag("mg1_photo_solved") {
                    self.set_flag("mg1_photo_solved", true);
                    self.set_flag("minigame_photo_solved", true);
                    self.add_stat("clues_found", 1);
                    self.time = "22:08".into();
                    self.last_sfx = Some("assets/audio/sfx_unlock.mp3".into());
                    self.push_notif(
                        "notes",
                        None,
                        "Foto Cermin Pulih",
                        "Angka di embun kaca kebaca jelas: 1409 (PIN Notes Dinda!)",
                        "22:08",
                    );
                    self.check_milestones(&story);
                }
            }
            "minigame:audio_solved" => {
                if !self.flag("mg2_audio_solved") {
                    self.set_flag("mg2_audio_solved", true);
                    self.set_flag("minigame_audio_solved", true);
                    self.add_stat("clues_found", 1);
                    self.add_stat("trust_dinda", 1);
                    self.time = "23:34".into();
                    self.last_sfx = Some("assets/audio/sfx_door_knock_soft.mp3".into());
                    self.push_notif(
                        "voicememos",
                        None,
                        "Voice Memo Jernih",
                        "Dinda menyebut kode kotak kayu belakang lemari: 9809!",
                        "23:34",
                    );
                    self.check_milestones(&story);
                }
            }
            "inspect:gmail" => {
                if self.unlocked_apps.contains("gmail") && !self.flag("read_gmail_arsip") {
                    self.set_flag("read_gmail_arsip", true);
                    self.add_stat("clues_found", 1);
                    self.time = "00:42".into();
                    self.check_milestones(&story);
                }
            }
            "inspect:safari" => {
                if self.unlocked_apps.contains("safari") && !self.flag("read_safari_ritual") {
                    self.set_flag("read_safari_ritual", true);
                    self.add_stat("clues_found", 1);
                    self.time = "00:48".into();
                    self.check_milestones(&story);
                }
            }
            "minigame:cctv_solved" => {
                if !self.flag("mg3_denah_solved") {
                    self.set_flag("mg3_denah_solved", true);
                    self.set_flag("minigame_cctv_solved", true);
                    self.add_stat("clues_found", 1);
                    self.time = "00:55".into();
                    self.last_sfx = Some("assets/audio/sfx_unlock.mp3".into());
                    self.push_notif(
                        "messages",
                        Some("riko"),
                        "Titik Buta CCTV Ditemukan",
                        "Jalur aman dari Kamar 09 ke tangga belakang terbuka! Koordinasi dengan Riko / Mbak Sari di Messages.",
                        "00:55",
                    );
                    self.check_milestones(&story);
                }
            }
            "minigame:seal_solved" => {
                self.set_flag("mg4_qte_survived", true);
                self.set_flag("minigame_seal_solved", true);
                self.act = 5;
                self.time = "03:00".into();
                self.battery = 9;
                self.set_flag("act5_climax", true);
                self.last_sfx = Some("assets/audio/sfx_door_knock_hard.mp3".into());
                self.last_fx = Some("glitch_heavy".into());
            }
            "minigame:seal_failed" => {
                self.add_stat("sanity", -25);
                self.act = 5;
                self.time = "03:00".into();
                self.battery = 9;
                self.set_flag("act5_climax", true);
                self.last_sfx = Some("assets/audio/sfx_heartbeat.mp3".into());
                self.last_fx = Some("glitch_heavy".into());
            }
            _ => {}
        }

        Ok(self.build_view_json())
    }

    pub fn choose(&mut self, choice_id: &str) -> Result<String, String> {
        let story = self.story.as_ref().ok_or("Story not loaded")?.clone();
        self.last_sfx = None;
        self.last_fx = None;

        match choice_id {
            "c_102_sapa" | "c_102_silent" => {
                if !self.flag("replied_group_b1") {
                    self.set_flag("replied_group_b1", true);
                    if choice_id == "c_102_sapa" {
                        self.set_flag("told_bukos_about_phone", true);
                        self.add_stat("suspicion_bukos", 1);
                        self.add_stat("trust_riko", 1);
                        self.push_msg("group", "player", "Halo semua! Btw di laci kamar 09 ada HP ketinggalan nih.", "21:18", false);
                    } else {
                        self.add_stat("trust_riko", 1);
                        self.add_stat("trust_sari", 1);
                        self.push_msg("group", "player", "Halo semuanya, salam kenal ya.", "21:18", false);
                    }
                    // Chain-reaction #1: Unlock Dinda DM + push notification!
                    if !self.flag("unlocked_dinda_chat") {
                        self.set_flag("unlocked_dinda_chat", true);
                        self.push_node_bubbles(&story, "dinda", "dinda", "n_103_b1_dinda_ping", "21:19", false);
                        self.unread_threads.insert("dinda".into());
                        if let Some(dp) = self.node_text(&story, "n_103_b1_dinda_ping") {
                            self.push_notif("messages", Some("dinda"), "Dinda (Penghuni Lama)", &dp, "21:19");
                        }
                    }
                }
            }
            "c_102_ramah" | "c_102_kepo" => {
                if !self.flag("replied_dinda_b1") {
                    self.set_flag("replied_dinda_b1", true);
                    if choice_id == "c_102_ramah" {
                        self.add_stat("trust_dinda", 2);
                        self.push_msg("dinda", "player", "Iya kak, gue baru masuk malem ini. Aman, HP-nya masih utuh. Mau gue titipin ke Bu Kos?", "21:20", false);
                    } else {
                        self.add_stat("trust_dinda", 1);
                        self.add_stat("clues_found", 1);
                        self.push_msg("dinda", "player", "Iya nih nemu di laci. Btw kok HP ini gabisa di-reset sih? Ada MDM KosanMawar segala.", "21:20", false);
                    }
                    self.push_node_bubbles(&story, "dinda", "dinda", "n_104_b1_dinda_panic", "21:22", false);
                    self.time = "21:30".into();

                    // Chain-reaction #2: Unlock Riko (Kamar 08) DM + push notification!
                    if !self.flag("unlocked_riko_chat") {
                        self.set_flag("unlocked_riko_chat", true);
                        self.push_node_bubbles(&story, "riko", "riko", "n_108_b1_riko", "21:35", false);
                        self.unread_threads.insert("riko".into());
                        if let Some(riko_preview) = self.node_text(&story, "n_108_b1_riko") {
                            self.push_notif("messages", Some("riko"), "Riko - Kamar 08", &riko_preview, "21:35");
                        }
                    }
                }
            }
            "c_105_akrab" | "c_105_singkat" => {
                if !self.flag("replied_riko_b1") {
                    self.set_flag("replied_riko_b1", true);
                    if choice_id == "c_105_akrab" {
                        self.add_stat("trust_riko", 2);
                        self.push_msg("riko", "player", "Siap Ko! Btw tau kenapa Dinda pindah buru-buru?", "21:36", false);
                        self.push_node_bubbles(&story, "riko", "riko", "n_108b_riko_reply", "21:38", false);
                    } else {
                        self.add_stat("trust_riko", 1);
                        self.push_msg("riko", "player", "Oke makasih infonya bro.", "21:36", false);
                    }

                    // Chain-reaction #3: Unlock Mbak Sari (Kamar 05) DM + push notification!
                    if !self.flag("unlocked_sari_chat") {
                        self.set_flag("unlocked_sari_chat", true);
                        self.push_node_bubbles(&story, "sari", "sari", "n_109_b1_sari", "21:42", false);
                        self.unread_threads.insert("sari".into());
                        if let Some(sari_preview) = self.node_text(&story, "n_109_b1_sari") {
                            self.push_notif("messages", Some("sari"), "Mbak Sari - Kamar 05", &sari_preview, "21:42");
                        }
                    }
                }
            }
            "c_104_bukos" => {
                if !self.flag("told_bukos_about_phone") {
                    self.set_flag("told_bukos_about_phone", true);
                    self.add_stat("suspicion_bukos", 2);
                    self.add_stat("sanity", -5);
                    self.push_msg("bu_kos", "player", "Bu Ratna, ada HP Dinda ketinggalan di laci Kamar 09 nih.", "21:46", false);
                    self.push_node_bubbles(&story, "bu_kos", "bu_kos", "n_110_b1_bukos", "21:48", false);
                }
            }
            "c_306_riko" => {
                if !self.flag("ally_chosen") {
                    self.set_flag("ally_chosen", true);
                    self.set_flag("ally_riko", true);
                    self.add_stat("trust_riko", 2);
                    self.push_msg("riko", "player", "Ko, liat foto & arsip kelurahan 1998 ini. Kita harus siaga bareng sebelum jam 3!", "01:12", false);
                    self.push_node_bubbles(&story, "riko", "riko", "n_307_b3_riko_ally", "01:15", false);
                    self.start_act4(&story);
                }
            }
            "c_306_sari" => {
                if !self.flag("ally_chosen") {
                    self.set_flag("ally_chosen", true);
                    self.set_flag("ally_sari", true);
                    self.add_stat("trust_sari", 2);
                    self.push_msg("sari", "player", "Mbak Sari, situasi di Kamar 09 makin gawat. Boleh numpang kamar 05 sampai pagi?", "01:12", false);
                    self.push_node_bubbles(&story, "sari", "sari", "n_308_b3_sari_ally", "01:15", false);
                    self.start_act4(&story);
                }
            }
            "c_306_solo" => {
                if !self.flag("ally_chosen") {
                    self.set_flag("ally_chosen", true);
                    self.start_act4(&story);
                }
            }
            "c_402_lapor_bukos" => {
                self.trigger_ending(&story, "end_bad_betrayed");
            }
            "c_501_secret_ritual" => {
                self.set_flag("ritual_box_open", true);
                self.time = "03:08".into();
                self.last_sfx = Some("assets/audio/sfx_heartbeat.mp3".into());
            }
            "c_501_kabur_riko" => {
                if self.stat("sanity") >= 30 {
                    self.trigger_ending(&story, "end_good_escape");
                } else {
                    self.trigger_ending(&story, "end_bad_trapped");
                }
            }
            "c_501_pindah_sari" => {
                self.trigger_ending(&story, "end_neutral_transfer");
            }
            "c_501_kabur_solo" => {
                if self.stat("sanity") >= 30 {
                    self.trigger_ending(&story, "end_tragic_loop");
                } else {
                    self.trigger_ending(&story, "end_bad_trapped");
                }
            }
            "c_501_menyerah" => {
                self.trigger_ending(&story, "end_bad_trapped");
            }
            _ => return Err(format!("Unknown choice '{}'", choice_id)),
        }

        Ok(self.build_view_json())
    }

    fn check_milestones(&mut self, story: &Json) {
        // Act 2 (23:00): after Calendar + Minigame 1 Photo Puzzle
        if self.flag("checked_calendar") && self.flag("mg1_photo_solved") && self.act < 2 {
            self.act = 2;
            self.time = "23:00".into();
            self.battery = 28;
            self.last_sfx = Some("assets/audio/sfx_horror_sting.mp3".into());
            self.last_fx = Some("vibrate".into());
            self.push_notif(
                "notes",
                None,
                "23:00 WIB — Lampu Lorong Padam",
                "Gunakan PIN 1409 di Notes & bersihkan static Voice Memo Dinda!",
                "23:00",
            );
        }

        // Act 3 (00:30): after Notes unlocked + Minigame 2 Audio Tuner
        if self.flag("read_deleted_notes") && self.flag("mg2_audio_solved") && self.act < 3 {
            self.act = 3;
            self.time = "00:30".into();
            self.battery = 19;
            self.unlocked_apps.insert("gmail".into());
            self.unlocked_apps.insert("safari".into());
            self.last_sfx = Some("assets/audio/sfx_doorknob_rattle.mp3".into());
            self.last_fx = Some("vibrate".into());
            self.push_notif(
                "gmail",
                None,
                "00:30 WIB — Gmail & Safari Sinkron",
                "Cek email arsip 1998 di Gmail, utas Safari, dan Denah Titik Buta CCTV di Maps!",
                "00:30",
            );
        }

        // Act 3 Ally Coordination ready
        if self.flag("read_gmail_arsip")
            && self.flag("read_safari_ritual")
            && self.flag("mg3_denah_solved")
            && !self.flag("ally_ready")
        {
            self.set_flag("ally_ready", true);
            self.time = "01:10".into();
            self.push_notif(
                "messages",
                Some("riko"),
                "01:10 WIB — Semua Bukti Terkumpul",
                "Buka Messages untuk koordinasi dengan Riko atau Mbak Sari sebelum jam rawan!",
                "01:10",
            );
        }

        let _ = story;
    }

    fn start_act4(&mut self, story: &Json) {
        if self.flag("act4_started") {
            return;
        }
        self.set_flag("act4_started", true);
        self.act = 4;
        self.time = "01:45".into();
        self.battery = 13;
        if let Some(bk) = self.node_text(story, "n_401_b4_intro") {
            self.push_msg("bu_kos", "bu_kos", &bk, "01:45", false);
            self.unread_threads.insert("bu_kos".into());
            self.push_notif("messages", Some("bu_kos"), "Bu Ratna (Bu Kos)", &bk, "01:45");
        }
        if let Some(call_tx) = story
            .get("appsData")
            .and_then(|a| a.get("incomingCall"))
            .and_then(|c| c.get_str("transcript"))
        {
            self.push_msg("unknown", "unknown", call_tx, "01:52", true);
            self.unread_threads.insert("unknown".into());
        }
        self.last_sfx = Some("assets/audio/sfx_door_knock_hard.mp3".into());
        self.last_fx = Some("glitch_heavy".into());
    }

    fn trigger_ending(&mut self, story: &Json, node_id: &str) {
        if let Some(node) = story.get("nodes").and_then(|n| n.get(node_id)) {
            if let Some(eid) = node.get_str("endingId") {
                self.active_ending = Some(node_id.to_string());
                self.unlocked_endings.insert(eid.to_string());
                if let Some(t) = node.get_str("time") {
                    self.time = t.to_string();
                }
                self.last_sfx = node.get_str("sfx").map(|s| s.to_string());
                self.last_fx = node.get_str("fx").map(|s| s.to_string());
            }
        }
    }

    pub fn submit_passcode(&mut self, scope: &str, code: &str) -> Result<String, String> {
        let story = self.story.as_ref().ok_or("Story not loaded")?.clone();
        let expected = story
            .get("initialState")
            .and_then(|s| s.get("passcodes"))
            .and_then(|p| p.get_str(scope))
            .ok_or("Unknown passcode scope")?
            .to_string();

        let matched = code.trim() == expected.trim();
        let mut resp = BTreeMap::new();
        resp.insert("ok".into(), Json::Bool(matched));

        if scope == "notes" {
            if matched {
                self.set_flag("unlocked_notes", true);
                self.set_flag("read_deleted_notes", true);
                self.unlocked_apps.insert("gmail".into());
                self.unlocked_apps.insert("safari".into());
                self.add_stat("clues_found", 1);
                self.last_sfx = Some("assets/audio/sfx_unlock.mp3".into());
                self.check_milestones(&story);
                resp.insert("message".into(), Json::Str("PIN 1409 benar! Catatan Dinda & Recently Deleted terbuka.".into()));
            } else {
                self.add_stat("sanity", -5);
                self.last_sfx = Some("assets/audio/sfx_error_buzz.mp3".into());
                resp.insert("message".into(), Json::Str("PIN salah. Susun foto cermin robek di Photos dulu!".into()));
            }
        } else if scope == "ritual_box" {
            if matched {
                self.trigger_ending(&story, "end_secret_ritual");
                resp.insert("message".into(), Json::Str("KLIK! Gembok 9809 terbuka!".into()));
            } else {
                self.trigger_ending(&story, "end_bad_trapped");
                resp.insert("message".into(), Json::Str("Kode salah... pintu kamar jebol!".into()));
            }
        }

        resp.insert("view".into(), parse_json(&self.build_view_json())?);
        Ok(Json::Object(resp).to_json_string())
    }

    pub fn consume_notifs(&mut self) -> String {
        let arr: Vec<Json> = self.pending_notifs.drain(..).map(|n| n.to_json()).collect();
        Json::Array(arr).to_json_string()
    }

    pub fn export_save(&self) -> String {
        let mut m = BTreeMap::new();
        m.insert("unlocked_phone".into(), Json::Bool(self.unlocked_phone));
        m.insert("act".into(), Json::Number(self.act as f64));
        m.insert("time".into(), Json::Str(self.time.clone()));
        m.insert("battery".into(), Json::Number(self.battery as f64));
        m.insert("seq".into(), Json::Number(self.seq as f64));
        m.insert("active_ending".into(), self.active_ending.clone().map(Json::Str).unwrap_or(Json::Null));

        let mut st = BTreeMap::new();
        for (k, v) in &self.stats {
            st.insert(k.clone(), Json::Number(*v as f64));
        }
        m.insert("stats".into(), Json::Object(st));

        let mut fl = BTreeMap::new();
        for (k, v) in &self.flags {
            fl.insert(k.clone(), Json::Bool(*v));
        }
        m.insert("flags".into(), Json::Object(fl));

        m.insert("unlocked_apps".into(), Json::Array(self.unlocked_apps.iter().cloned().map(Json::Str).collect()));
        m.insert("unread_threads".into(), Json::Array(self.unread_threads.iter().cloned().map(Json::Str).collect()));
        m.insert("unlocked_endings".into(), Json::Array(self.unlocked_endings.iter().cloned().map(Json::Str).collect()));
        m.insert("messages".into(), Json::Array(self.messages.iter().map(|c| c.to_json()).collect()));

        seal_save_token(Json::Object(m).to_json_string().as_bytes())
    }

    pub fn import_save(&mut self, token: &str) -> Result<String, String> {
        let bytes = unseal_save_token(token).map_err(|e| e.to_string())?;
        let text = std::str::from_utf8(&bytes).map_err(|_| "Bad save UTF-8".to_string())?;
        let obj = parse_json(text)?;

        self.unlocked_phone = obj.get_bool("unlocked_phone").unwrap_or(false);
        self.act = obj.get_i64("act").unwrap_or(1) as i32;
        self.time = obj.get_str("time").unwrap_or("21:15").to_string();
        self.battery = obj.get_i64("battery").unwrap_or(38) as i32;
        self.seq = obj.get_i64("seq").unwrap_or(1) as u32;
        self.active_ending = obj.get_str("active_ending").map(|s| s.to_string());
        self.pending_notifs.clear();

        self.stats.clear();
        if let Some(st) = obj.get("stats").and_then(|v| v.as_object()) {
            for (k, v) in st {
                if let Some(n) = v.as_i64() {
                    self.stats.insert(k.clone(), n as i32);
                }
            }
        }
        self.flags.clear();
        if let Some(fl) = obj.get("flags").and_then(|v| v.as_object()) {
            for (k, v) in fl {
                if let Some(b) = v.as_bool() {
                    self.flags.insert(k.clone(), b);
                }
            }
        }
        self.unlocked_apps = read_str_set(&obj, "unlocked_apps");
        self.unread_threads = read_str_set(&obj, "unread_threads");
        self.unlocked_endings = read_str_set(&obj, "unlocked_endings");
        self.messages.clear();
        if let Some(arr) = obj.get("messages").and_then(|v| v.as_array()) {
            for m in arr {
                if let Some(cm) = ChatMsg::from_json(m) {
                    self.messages.push(cm);
                }
            }
        }

        Ok(self.build_view_json())
    }

    pub fn reset(&mut self, keep_endings: bool) -> Result<String, String> {
        self.init_state(keep_endings)?;
        Ok(self.build_view_json())
    }

    fn build_thread_choices(&self, thread_id: &str) -> Vec<Json> {
        let mut out = Vec::new();
        let push = |out: &mut Vec<Json>, id: &str, label: &str| {
            let mut m = BTreeMap::new();
            m.insert("id".into(), Json::Str(id.into()));
            m.insert("label".into(), Json::Str(label.into()));
            out.push(Json::Object(m));
        };

        if thread_id == "group" && !self.flag("replied_group_b1") {
            push(&mut out, "c_102_sapa", "Halo semua! Btw di laci kamar 09 ada HP ketinggalan nih.");
            push(&mut out, "c_102_silent", "Halo semuanya, salam kenal ya.");
        }
        if thread_id == "dinda" && self.flag("unlocked_dinda_chat") && !self.flag("replied_dinda_b1") {
            push(&mut out, "c_102_ramah", "Iya kak, gue baru masuk malem ini. Aman, HP-nya masih utuh. Mau gue titipin ke Bu Kos?");
            push(&mut out, "c_102_kepo", "Iya nih nemu di laci. Btw kok HP ini gabisa di-reset sih? Ada MDM KosanMawar segala.");
        }
        if thread_id == "riko" && self.flag("unlocked_riko_chat") && !self.flag("replied_riko_b1") {
            push(&mut out, "c_105_akrab", "Siap Ko! Btw tau kenapa Dinda pindah buru-buru?");
            push(&mut out, "c_105_singkat", "Oke makasih infonya bro.");
        }
        if thread_id == "bu_kos" && self.flag("replied_sari_b1") && !self.flag("told_bukos_about_phone") && self.act == 1 {
            push(&mut out, "c_104_bukos", "Lapor Bu Ratna soal HP Dinda yang ketinggalan di laci");
        }
        if thread_id == "riko" && self.flag("ally_ready") && !self.flag("ally_chosen") {
            push(&mut out, "c_306_riko", "Kirim bukti ke Riko & ajak siaga kabur bareng!");
            push(&mut out, "c_306_solo", "Simpan sendiri dulu, jangan libatin penghuni lain");
        }
        if thread_id == "sari" && self.flag("ally_ready") && !self.flag("ally_chosen") {
            push(&mut out, "c_306_sari", "Minta izin numpang kunci Kamar 05 Mbak Sari sampai pagi");
        }
        if (thread_id == "bu_kos" || thread_id == "unknown") && self.flag("act4_started") && !self.flag("act5_climax") {
            push(&mut out, "c_402_lapor_bukos", "Buka pintu & serahin HP ke Bu Ratna biar masalah selesai");
        }
        if (thread_id == "bu_kos" || thread_id == "unknown" || thread_id == "riko")
            && self.flag("act5_climax")
            && !self.flag("ritual_box_open")
            && self.active_ending.is_none()
        {
            if self.flag("mg1_photo_solved")
                && self.flag("mg2_audio_solved")
                && self.flag("mg3_denah_solved")
                && self.flag("read_gmail_arsip")
                && self.flag("read_safari_ritual")
                && self.flag("found_photo_jimat")
            {
                push(&mut out, "c_501_secret_ritual", "[SECRET] Geser lemari, buka kotak kayu (9809) & bakar jimat Mawar!");
            }
            if self.flag("ally_riko") && self.flag("mg3_denah_solved") {
                push(&mut out, "c_501_kabur_riko", "Kabur bareng Riko lewat titik buta CCTV tangga belakang!");
            }
            if self.flag("ally_sari") {
                push(&mut out, "c_501_pindah_sari", "Lari ke Kamar 05 Mbak Sari pakai kunci di pot kaktus!");
            }
            push(&mut out, "c_501_kabur_solo", "Kabur sendirian lewat jendela belakang bawa HP Dinda");
            push(&mut out, "c_501_menyerah", "Nggak kuat lagi... buka pintu kamar sekarang.");
        }
        out
    }

    pub fn build_view_json(&self) -> String {
        let Some(story) = &self.story else {
            return "{}".into();
        };
        let mut root = BTreeMap::new();
        if let Some(meta) = story.get("meta") {
            root.insert("meta".into(), meta.clone());
        }
        if let Some(chars) = story.get("characters") {
            root.insert("characters".into(), chars.clone());
        }

        let mut st = BTreeMap::new();
        st.insert("unlockedPhone".into(), Json::Bool(self.unlocked_phone));
        st.insert("act".into(), Json::Number(self.act as f64));
        st.insert("time".into(), Json::Str(self.time.clone()));
        st.insert("battery".into(), Json::Number(self.battery as f64));
        st.insert("escapeStarted".into(), Json::Bool(false));
        st.insert("ritualBoxOpen".into(), Json::Bool(self.flag("ritual_box_open")));
        st.insert("act4Started".into(), Json::Bool(self.flag("act4_started")));
        st.insert("currentBgm".into(), self.current_bgm.clone().map(Json::Str).unwrap_or(Json::Null));
        st.insert("lastSfx".into(), self.last_sfx.clone().map(Json::Str).unwrap_or(Json::Null));
        st.insert("lastFx".into(), self.last_fx.clone().map(Json::Str).unwrap_or(Json::Null));

        let mut stats_obj = BTreeMap::new();
        for (k, v) in &self.stats {
            stats_obj.insert(k.clone(), Json::Number(*v as f64));
        }
        st.insert("stats".into(), Json::Object(stats_obj));

        let mut flags_obj = BTreeMap::new();
        for (k, v) in &self.flags {
            flags_obj.insert(k.clone(), Json::Bool(*v));
        }
        st.insert("flags".into(), Json::Object(flags_obj));
        st.insert("unlockedApps".into(), Json::Array(self.unlocked_apps.iter().cloned().map(Json::Str).collect()));
        st.insert("unreadThreads".into(), Json::Array(self.unread_threads.iter().cloned().map(Json::Str).collect()));
        root.insert("state".into(), Json::Object(st));

        // Threads for v3.1.0 characters
        let thread_defs = [
            ("dinda", "Dinda (Penghuni Lama)", "dinda"),
            ("group", "Grup Kosan Mawar", "group"),
            ("riko", "Riko - Kamar 08", "riko"),
            ("sari", "Mbak Sari - Kamar 05", "sari"),
            ("bu_kos", "Bu Ratna (Bu Kos)", "bu_kos"),
            ("unknown", "+62 813-0009-0909", "unknown"),
        ];
        let mut threads_arr = Vec::new();
        for (tid, title, avatar_key) in thread_defs {
            let msgs: Vec<Json> = self
                .messages
                .iter()
                .filter(|m| m.thread_id == tid && !m.text.trim().is_empty())
                .map(|m| m.to_json())
                .collect();
            let choices = self.build_thread_choices(tid);
            if msgs.is_empty() && choices.is_empty() {
                continue;
            }
            let mut to = BTreeMap::new();
            to.insert("id".into(), Json::Str(tid.into()));
            to.insert("title".into(), Json::Str(title.into()));
            to.insert("avatarKey".into(), Json::Str(avatar_key.into()));
            to.insert("unread".into(), Json::Bool(self.unread_threads.contains(tid)));
            to.insert("messages".into(), Json::Array(msgs));
            to.insert("choices".into(), Json::Array(choices));
            threads_arr.push(Json::Object(to));
        }
        root.insert("threads".into(), Json::Array(threads_arr));

        // Anti-spoiler filtered appsData from v3.1.0
        let mut apps_out = BTreeMap::new();
        if let Some(apps) = story.get("appsData") {
            if let Some(cal) = apps.get("calendar") {
                apps_out.insert("calendar".into(), cal.clone());
            }
            if let Some(rem) = apps.get("reminders") {
                apps_out.insert("reminders".into(), rem.clone());
            }
            if let Some(photos) = apps.get("photos") {
                apps_out.insert("photos".into(), photos.clone());
            }
            if self.unlocked_apps.contains("gmail") {
                if let Some(g) = apps.get("gmail") {
                    apps_out.insert("gmail".into(), g.clone());
                }
            } else {
                apps_out.insert("gmail".into(), Json::Array(vec![]));
            }
            if self.unlocked_apps.contains("safari") {
                if let Some(s) = apps.get("safari") {
                    apps_out.insert("safari".into(), s.clone());
                }
            } else {
                apps_out.insert("safari".into(), Json::Null);
            }
            if let Some(vm) = apps.get("voiceMemos") {
                apps_out.insert("voiceMemos".into(), vm.clone());
            }
        }
        let mut notes_obj = BTreeMap::new();
        notes_obj.insert("unlocked".into(), Json::Bool(self.flag("unlocked_notes")));
        if self.flag("unlocked_notes") {
            let secret = self.node_text(story, "n_202_b2_notes").unwrap_or_default();
            notes_obj.insert("secretText".into(), Json::Str(secret));
            if let Some(del) = story.get("appsData").and_then(|a| a.get("notesRecentlyDeleted")) {
                notes_obj.insert("recentlyDeleted".into(), del.clone());
            }
        } else {
            notes_obj.insert("secretText".into(), Json::Null);
            notes_obj.insert("recentlyDeleted".into(), Json::Array(vec![]));
        }
        apps_out.insert("notes".into(), Json::Object(notes_obj));
        root.insert("appsData".into(), Json::Object(apps_out));

        // Active Ending + All 6 Endings Gallery
        if let Some(enode_id) = &self.active_ending {
            if let Some(enode) = story.get("nodes").and_then(|n| n.get(enode_id)) {
                let mut ae = BTreeMap::new();
                ae.insert("id".into(), Json::Str(enode.get_str("endingId").unwrap_or("").into()));
                ae.insert("title".into(), Json::Str(enode.get_str("endingTitle").unwrap_or("").into()));
                ae.insert("text".into(), Json::Str(enode.get_str("text").unwrap_or("").into()));
                root.insert("activeEnding".into(), Json::Object(ae));
            }
        } else {
            root.insert("activeEnding".into(), Json::Null);
        }

        let mut endings_arr = Vec::new();
        if let Some(nodes) = story.get("nodes").and_then(|v| v.as_object()) {
            for (_nid, n) in nodes {
                if n.get_str("type") == Some("ending") {
                    let eid = n.get_str("endingId").unwrap_or("");
                    let unlocked = self.unlocked_endings.contains(eid);
                    let mut eo = BTreeMap::new();
                    eo.insert("id".into(), Json::Str(eid.into()));
                    eo.insert("unlocked".into(), Json::Bool(unlocked));
                    eo.insert(
                        "title".into(),
                        Json::Str(if unlocked {
                            n.get_str("endingTitle").unwrap_or("Ending").into()
                        } else {
                            "??? (Terkunci)".into()
                        }),
                    );
                    endings_arr.push(Json::Object(eo));
                }
            }
        }
        root.insert("endings".into(), Json::Array(endings_arr));

        Json::Object(root).to_json_string()
    }
}

fn read_str_set(obj: &Json, key: &str) -> BTreeSet<String> {
    let mut set = BTreeSet::new();
    if let Some(arr) = obj.get(key).and_then(|v| v.as_array()) {
        for v in arr {
            if let Some(s) = v.as_str() {
                set.insert(s.to_string());
            }
        }
    }
    set
}

/// Splits long chat paragraphs into natural 1–2 sentence iMessage bubbles (~75–125 chars each).
fn split_into_chat_bubbles(text: &str) -> Vec<String> {
    let trimmed = text.trim();
    if trimmed.len() <= 95 {
        return vec![trimmed.to_string()];
    }
    let mut chunks = Vec::new();
    let mut cur = String::new();
    let chars: Vec<char> = trimmed.chars().collect();
    let mut i = 0;
    while i < chars.len() {
        let ch = chars[i];
        cur.push(ch);
        let at_punct = matches!(ch, '.' | '!' | '?');
        let next_is_space = i + 1 < chars.len() && chars[i + 1] == ' ';
        if at_punct && next_is_space && cur.trim().len() >= 48 {
            chunks.push(cur.trim().to_string());
            cur.clear();
            i += 1; // skip the space
        }
        i += 1;
    }
    if !cur.trim().is_empty() {
        if let Some(last) = chunks.last_mut() {
            if cur.trim().len() < 28 {
                last.push(' ');
                last.push_str(cur.trim());
                return chunks;
            }
        }
        chunks.push(cur.trim().to_string());
    }
    chunks
}
