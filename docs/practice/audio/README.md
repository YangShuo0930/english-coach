# Practice audio

These recordings are synthetic readings of the original lesson text in `../lessons.js`. They were generated locally with [Piper 1.8.0](https://github.com/OHF-Voice/piper1-gpl) and the [en_US-ljspeech-medium voice](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/ljspeech/medium/MODEL_CARD). The voice model was trained from scratch using the [public-domain LJ Speech Dataset](https://keithito.com/LJ-Speech-Dataset/).

The browser plays ten MP3 files. The Piper generator, its model files, and the original dataset are separate from this demo.

To regenerate a clip, use Piper's Python API with the corresponding lesson sentence and a length scale of 1.08. Export the resulting WAV to mono MP3 at 64 kbps.
