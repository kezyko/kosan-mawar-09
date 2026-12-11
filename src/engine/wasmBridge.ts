import type { GameView, PasscodeSubmitResult, PushNotif } from '../types/story';

interface WasmExports {
  memory: WebAssembly.Memory;
  wasm_alloc(len: number): number;
  wasm_dealloc(ptr: number, len: number): void;
  last_result_ptr(): number;
  last_result_len(): number;
  engine_load_encrypted_story(ptr: number, len: number): number;
  engine_get_view(): number;
  engine_unlock_phone(): number;
  engine_app_event(evPtr: number, evLen: number): number;
  engine_choose(choicePtr: number, choiceLen: number): number;
  engine_submit_passcode(
    scopePtr: number,
    scopeLen: number,
    codePtr: number,
    codeLen: number,
  ): number;
  engine_consume_notifs(): number;
  engine_export_save(): number;
  engine_import_save(ptr: number, len: number): number;
  engine_reset(keepEndings: number): number;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8');

export class KosanWasmBridge {
  private exports: WasmExports;

  private constructor(exports: WasmExports) {
    this.exports = exports;
  }

  static async init(wasmUrl = './wasm/kosan_engine.wasm'): Promise<KosanWasmBridge> {
    const res = await fetch(wasmUrl);
    if (!res.ok) throw new Error(`Failed to fetch WASM (${res.status})`);
    const { instance } = await WebAssembly.instantiate(await res.arrayBuffer(), {});
    return new KosanWasmBridge(instance.exports as unknown as WasmExports);
  }

  private writeBytes(data: Uint8Array): { ptr: number; len: number } {
    const ptr = this.exports.wasm_alloc(data.length);
    new Uint8Array(this.exports.memory.buffer, ptr, data.length).set(data);
    return { ptr, len: data.length };
  }

  private writeString(text: string): { ptr: number; len: number } {
    return this.writeBytes(encoder.encode(text));
  }

  private readLastResult(): string {
    const ptr = this.exports.last_result_ptr();
    const len = this.exports.last_result_len();
    return decoder.decode(new Uint8Array(this.exports.memory.buffer, ptr, len));
  }

  private checkCode(code: number): string {
    const text = this.readLastResult();
    if (code !== 0) {
      try {
        const parsed = JSON.parse(text) as { error?: string };
        throw new Error(parsed.error || `WASM error ${code}`);
      } catch {
        throw new Error(text || `WASM error ${code}`);
      }
    }
    return text;
  }

  async loadEncryptedStory(storyUrl = './data/story.enc'): Promise<GameView> {
    const res = await fetch(storyUrl);
    if (!res.ok) throw new Error(`Failed to fetch story.enc (${res.status})`);
    const bytes = new Uint8Array(await res.arrayBuffer());
    const buf = this.writeBytes(bytes);
    try {
      return JSON.parse(this.checkCode(this.exports.engine_load_encrypted_story(buf.ptr, buf.len))) as GameView;
    } finally {
      this.exports.wasm_dealloc(buf.ptr, buf.len);
    }
  }

  unlockPhone(): GameView {
    return JSON.parse(this.checkCode(this.exports.engine_unlock_phone())) as GameView;
  }

  appEvent(ev: string): GameView {
    const buf = this.writeString(ev);
    try {
      return JSON.parse(this.checkCode(this.exports.engine_app_event(buf.ptr, buf.len))) as GameView;
    } finally {
      this.exports.wasm_dealloc(buf.ptr, buf.len);
    }
  }

  choose(choiceId: string): GameView {
    const buf = this.writeString(choiceId);
    try {
      return JSON.parse(this.checkCode(this.exports.engine_choose(buf.ptr, buf.len))) as GameView;
    } finally {
      this.exports.wasm_dealloc(buf.ptr, buf.len);
    }
  }

  submitPasscode(scope: 'notes' | 'ritual_box', code: string): PasscodeSubmitResult {
    const sBuf = this.writeString(scope);
    const cBuf = this.writeString(code);
    try {
      return JSON.parse(
        this.checkCode(this.exports.engine_submit_passcode(sBuf.ptr, sBuf.len, cBuf.ptr, cBuf.len)),
      ) as PasscodeSubmitResult;
    } finally {
      this.exports.wasm_dealloc(sBuf.ptr, sBuf.len);
      this.exports.wasm_dealloc(cBuf.ptr, cBuf.len);
    }
  }

  consumeNotifs(): PushNotif[] {
    return JSON.parse(this.checkCode(this.exports.engine_consume_notifs())) as PushNotif[];
  }

  exportSave(): string {
    return this.checkCode(this.exports.engine_export_save());
  }

  importSave(token: string): GameView {
    const buf = this.writeString(token);
    try {
      return JSON.parse(this.checkCode(this.exports.engine_import_save(buf.ptr, buf.len))) as GameView;
    } finally {
      this.exports.wasm_dealloc(buf.ptr, buf.len);
    }
  }

  reset(keepEndings = true): GameView {
    return JSON.parse(this.checkCode(this.exports.engine_reset(keepEndings ? 1 : 0))) as GameView;
  }
}
