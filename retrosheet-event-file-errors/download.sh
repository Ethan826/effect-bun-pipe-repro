#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p data

download() {
    archive=$1
    expected=$2
    destination="data/$archive"
    curl --fail --location --show-error --silent \
        "https://www.retrosheet.org/events/$archive" --output "$destination"
    if command -v shasum >/dev/null 2>&1; then
        actual=$(shasum -a 256 "$destination")
    else
        actual=$(sha256sum "$destination")
    fi
    actual=${actual%% *}
    if [ "$actual" != "$expected" ]; then
        printf '%s\n' "SHA-256 mismatch for $archive. Retrosheet may have corrected the files." \
            "Expected: $expected" "Received: $actual" >&2
        exit 1
    fi
    printf 'Verified SHA-256 for %s\n' "$archive"
}

download 2010seve.zip bef5b844c09c5d891f78bccf5e860aee5db2196c31479996127dc7c678d4d3a5
download 2023eve.zip 6ff4b1205fc3a613afb311b76251384ca3d6a8266ea9d2593448a7222b97ebbe
mkdir -p data/events
unzip -oq data/2010seve.zip -d data/events
unzip -oq data/2023eve.zip -d data/events
