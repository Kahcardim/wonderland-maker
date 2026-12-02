Runtime dependencies, pinned to 1.66.5:

mediabunny
https://www.npmjs.com/package/mediabunny/v/1.66.5
https://github.com/Vanilagy/mediabunny
MPL-2.0, license in MEDIABUNNY-LICENSE. Distribution bundle is unmodified.

@mediabunny/aac-encoder
https://www.npmjs.com/package/@mediabunny/aac-encoder/v/1.66.5
https://github.com/Vanilagy/mediabunny/tree/main/packages/aac-encoder
MPL-2.0, license in AAC-ENCODER-LICENSE. Distribution bundle is unmodified.
The embedded FFmpeg encoder includes LGPL components. Notices and source/build
references are in aac-licenses/ffmpeg/. The extension uses the import map to
resolve its peer dependency to the same local Mediabunny instance.

MP4 fallback sincev0.4.1: @ffmpeg/core0.12.10, local single-thread worker; notices, license, binary reconstruction and source/build links in ffmpeg/README.txt. The previous @mediabunny/aac-encoder bundle is retained but no longer imported by the app.
