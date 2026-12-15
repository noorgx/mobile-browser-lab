# Builds AntennaPod from source (JDK 21, Android SDK 36), the same way its own CI does: ./gradlew assembleFreeDebug.
FROM eclipse-temurin:21-jdk-noble
ARG CMDLINE_TOOLS=13114758
ENV ANDROID_HOME=/opt/android-sdk
ENV PATH=$PATH:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools
RUN apt-get update && apt-get install -y --no-install-recommends unzip git curl && rm -rf /var/lib/apt/lists/* \
 && mkdir -p $ANDROID_HOME/cmdline-tools \
 && curl -fsSL -o /tmp/tools.zip https://dl.google.com/android/repository/commandlinetools-linux-${CMDLINE_TOOLS}_latest.zip \
 && unzip -q /tmp/tools.zip -d $ANDROID_HOME/cmdline-tools && mv $ANDROID_HOME/cmdline-tools/cmdline-tools $ANDROID_HOME/cmdline-tools/latest && rm /tmp/tools.zip \
 && yes | sdkmanager --licenses >/dev/null && sdkmanager "platforms;android-36" "build-tools;36.0.0" "platform-tools" >/dev/null
WORKDIR /src
COPY build.sh /usr/local/bin/build-antennapod
RUN chmod +x /usr/local/bin/build-antennapod   # the exec bit does not survive a Windows checkout
ENTRYPOINT ["build-antennapod"]
