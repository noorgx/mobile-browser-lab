#!/bin/bash
# docker-android's emulator Dockerfile runs a build secret named "extension" (the maintainers' own add-on step).
# Building Android 15 ourselves, there is nothing to add: an explicit no-op instead of a missing file (exit 127).
exit 0
