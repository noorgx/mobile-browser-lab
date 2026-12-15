# Android 15 (API 35) for the lab. docker-android publishes 10 to 14 only, and building its emulator Dockerfile
# outside its own pipeline fails on internal steps. So: the published Android 14 image, plus the API 35 system image,
# plus one entry in its start-up script's version table (which stops at 14.0).
FROM budtmo/docker-android:emulator_14.0_v3.9.1-p3
USER root
RUN yes | sdkmanager --licenses >/dev/null \
 && sdkmanager "platforms;android-35" "system-images;android-35;google_apis;x86_64" >/dev/null \
 && sed -i 's/"14.0": "34"/"14.0": "34",\n        "15.0": "35"/' /home/androidusr/docker-android/cli/src/device/emulator.py \
 && grep -q '"15.0": "35"' /home/androidusr/docker-android/cli/src/device/emulator.py \
 && chown -R androidusr /opt/android
ENV EMULATOR_ANDROID_VERSION=15.0 \
    EMULATOR_API_LEVEL=35
USER androidusr
