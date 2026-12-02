@ffmpeg/core 0.12.10, single thread, unmodified distribution JavaScript and WASM.
https://registry.npmjs.org/@ffmpeg/core/-/core-0.12.10.tgz
License: GPL-2.0-or-later; COPYING.GPL-2 included.
Source and reproducible build scripts: https://github.com/ffmpegwasm/ffmpeg.wasm/tree/v0.12.10
Build toolchain: https://github.com/ffmpegwasm/ffmpeg.wasm/tree/v0.12.10/build
Upstream FFmpeg sources and bundled codec dependencies are specified by those build scripts.
For delivery the WASM binary is split without modification into consecutive chunks of up to 8 MiB, from core-part-1.bin through core-part-4.bin. Concatenate the four parts in order to recover ffmpeg-core.wasm.
The application uses this module in a disposable Web Worker only when native AAC encoding is unavailable. No user media is sent to a server.
