//! แปลง GLSL 4.50 เป็น WGSL ในเบราว์เซอร์ ใช้ naga · เรียกจาก src/engine/webgpu.js โดยไม่ผ่าน wasm-bindgen
use naga::{
    back::wgsl,
    front::glsl::{Frontend, Options},
    valid::{Capabilities, ValidationFlags, Validator},
    ShaderStage,
};

/// จองที่ให้ฝั่ง JS เขียนข้อความเข้ามา
#[no_mangle]
pub extern "C" fn take(len: usize) -> *mut u8 {
    Box::into_raw(vec![0u8; len].into_boxed_slice()) as *mut u8
}

/// คืนที่ที่จองไว้
///
/// # Safety
/// `p` กับ `len` ต้องมาจาก `take` หรือผลของ `translate`
#[no_mangle]
pub unsafe extern "C" fn give(p: *mut u8, len: usize) {
    drop(Box::from_raw(std::ptr::slice_from_raw_parts_mut(p, len)));
}

fn run(src: &str, stage: ShaderStage) -> Result<String, String> {
    let module = Frontend::default()
        .parse(&Options::from(stage), src)
        .map_err(|e| e.emit_to_string(src))?;
    let info = Validator::new(ValidationFlags::all(), Capabilities::all())
        .validate(&module)
        .map_err(|e| e.emit_to_string(src))?;
    wgsl::write_string(&module, &info, wgsl::WriterFlags::empty()).map_err(|e| e.to_string())
}

/// ผล = [ผ่าน 1/0][ยาวกี่ไบต์][ข้อความ] · frag = 0 เวอร์เท็กซ์, 1 แฟรกเมนต์
///
/// # Safety
/// `p` กับ `len` ต้องมาจาก `take`
#[no_mangle]
pub unsafe extern "C" fn translate(p: *const u8, len: usize, frag: u32) -> *mut u8 {
    let src = String::from_utf8_lossy(std::slice::from_raw_parts(p, len));
    let stage = if frag == 1 { ShaderStage::Fragment } else { ShaderStage::Vertex };
    let (ok, text) = match run(&src, stage) {
        Ok(t) => (1u32, t),
        Err(t) => (0u32, t),
    };
    let mut out = Vec::with_capacity(8 + text.len());
    out.extend_from_slice(&ok.to_le_bytes());
    out.extend_from_slice(&(text.len() as u32).to_le_bytes());
    out.extend_from_slice(text.as_bytes());
    Box::into_raw(out.into_boxed_slice()) as *mut u8
}
