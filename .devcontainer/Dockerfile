# SPDX-FileCopyrightText: 2026 Sebastien Rousseau and Beonux contributors
# SPDX-License-Identifier: MIT OR Apache-2.0
FROM ubuntu:26.04@sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd
# Go fetches the version that core/go.mod names by itself.
RUN apt-get update -qq \
    && apt-get install -y --no-install-recommends \
        ca-certificates fonts-inter git golang-go lua5.4 make nodejs python3 shellcheck \
        qt6-declarative-dev-tools qml6-module-qttest qml6-module-qtquick qml6-module-qtquick-controls \
        qml6-module-qtquick-templates qml6-module-qtquick-window qml6-module-qtqml-workerscript
USER ubuntu
# The runtime of Qt is a library of its own, and the checks do not need it.
ENV PATH=/usr/lib/qt6/bin:$PATH QTRUNTIME=0
