pub mod crypto;
pub mod json;
pub mod state;

use state::GameEngine;
use std::alloc::{alloc as std_alloc, dealloc as std_dealloc, Layout};
use std::cell::RefCell;

thread_local! {
    static ENGINE: RefCell<GameEngine> = RefCell::new(GameEngine::new());
    static LAST_RESULT: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) };
}

fn store_result(s: String) -> i32 {
    LAST_RESULT.with(|buf| {
        *buf.borrow_mut() = s.into_bytes();
    });
    0
}

fn store_error(err: String) -> i32 {
    let escaped = err.replace('"', "\\\"");
    store_result(format!("{{\"error\":\"{}\"}}", escaped));
    -1
}

unsafe fn read_slice<'a>(ptr: *const u8, len: usize) -> &'a [u8] {
    if ptr.is_null() || len == 0 {
        &[]
    } else {
        std::slice::from_raw_parts(ptr, len)
    }
}

unsafe fn read_str<'a>(ptr: *const u8, len: usize) -> Result<&'a str, String> {
    std::str::from_utf8(read_slice(ptr, len)).map_err(|_| "Invalid UTF-8 argument".to_string())
}

#[no_mangle]
pub extern "C" fn wasm_alloc(len: usize) -> *mut u8 {
    if len == 0 {
        return std::ptr::null_mut();
    }
    let Ok(layout) = Layout::from_size_align(len, 1) else {
        return std::ptr::null_mut();
    };
    unsafe { std_alloc(layout) }
}

#[no_mangle]
pub extern "C" fn wasm_dealloc(ptr: *mut u8, len: usize) {
    if ptr.is_null() || len == 0 {
        return;
    }
    if let Ok(layout) = Layout::from_size_align(len, 1) {
        unsafe { std_dealloc(ptr, layout) }
    }
}

#[no_mangle]
pub extern "C" fn last_result_ptr() -> *const u8 {
    LAST_RESULT.with(|buf| buf.borrow().as_ptr())
}

#[no_mangle]
pub extern "C" fn last_result_len() -> usize {
    LAST_RESULT.with(|buf| buf.borrow().len())
}

#[no_mangle]
pub extern "C" fn engine_load_encrypted_story(ptr: *const u8, len: usize) -> i32 {
    let slice = unsafe { read_slice(ptr, len) };
    ENGINE.with(|eng| match eng.borrow_mut().load_encrypted_story(slice) {
        Ok(view) => store_result(view),
        Err(e) => store_error(e),
    })
}

#[no_mangle]
pub extern "C" fn engine_get_view() -> i32 {
    ENGINE.with(|eng| store_result(eng.borrow().build_view_json()))
}

#[no_mangle]
pub extern "C" fn engine_unlock_phone() -> i32 {
    ENGINE.with(|eng| match eng.borrow_mut().unlock_phone() {
        Ok(view) => store_result(view),
        Err(e) => store_error(e),
    })
}

#[no_mangle]
pub extern "C" fn engine_app_event(ev_ptr: *const u8, ev_len: usize) -> i32 {
    let ev = match unsafe { read_str(ev_ptr, ev_len) } {
        Ok(s) => s,
        Err(e) => return store_error(e),
    };
    ENGINE.with(|eng| match eng.borrow_mut().app_event(ev) {
        Ok(view) => store_result(view),
        Err(e) => store_error(e),
    })
}

#[no_mangle]
pub extern "C" fn engine_choose(choice_ptr: *const u8, choice_len: usize) -> i32 {
    let cid = match unsafe { read_str(choice_ptr, choice_len) } {
        Ok(s) => s,
        Err(e) => return store_error(e),
    };
    ENGINE.with(|eng| match eng.borrow_mut().choose(cid) {
        Ok(view) => store_result(view),
        Err(e) => store_error(e),
    })
}

#[no_mangle]
pub extern "C" fn engine_submit_passcode(
    scope_ptr: *const u8,
    scope_len: usize,
    code_ptr: *const u8,
    code_len: usize,
) -> i32 {
    let scope = match unsafe { read_str(scope_ptr, scope_len) } {
        Ok(s) => s,
        Err(e) => return store_error(e),
    };
    let code = match unsafe { read_str(code_ptr, code_len) } {
        Ok(s) => s,
        Err(e) => return store_error(e),
    };
    ENGINE.with(|eng| match eng.borrow_mut().submit_passcode(scope, code) {
        Ok(res) => store_result(res),
        Err(e) => store_error(e),
    })
}

#[no_mangle]
pub extern "C" fn engine_consume_notifs() -> i32 {
    ENGINE.with(|eng| store_result(eng.borrow_mut().consume_notifs()))
}

#[no_mangle]
pub extern "C" fn engine_export_save() -> i32 {
    ENGINE.with(|eng| store_result(eng.borrow().export_save()))
}

#[no_mangle]
pub extern "C" fn engine_import_save(ptr: *const u8, len: usize) -> i32 {
    let token = match unsafe { read_str(ptr, len) } {
        Ok(s) => s,
        Err(e) => return store_error(e),
    };
    ENGINE.with(|eng| match eng.borrow_mut().import_save(token) {
        Ok(view) => store_result(view),
        Err(e) => store_error(e),
    })
}

#[no_mangle]
pub extern "C" fn engine_reset(keep_endings: i32) -> i32 {
    ENGINE.with(|eng| match eng.borrow_mut().reset(keep_endings != 0) {
        Ok(view) => store_result(view),
        Err(e) => store_error(e),
    })
}
