#!/bin/sh
# สร้าง web/assets/gpu/*.wasm ใหม่ · ต้องมี rustup target add wasm32-unknown-unknown
set -e
cd "$(dirname "$0")/.."
T=wasm32-unknown-unknown
# ไม่ฝังพาธของเครื่องที่ build ลงในไฟล์
R="--remap-path-prefix=${CARGO_HOME:-$HOME/.cargo}=cargo --remap-path-prefix=$PWD=naka"
(cd rust/glsl && RUSTFLAGS="$R" cargo build --release --locked --target $T)
(cd rust/core && RUSTFLAGS="$R -C target-feature=+simd128" cargo build --release --locked --target $T)
cp rust/glsl/target/$T/release/naka_glsl.wasm web/assets/gpu/glsl.wasm
cp rust/core/target/$T/release/naka_core.wasm web/assets/gpu/core.wasm
ls -l web/assets/gpu
