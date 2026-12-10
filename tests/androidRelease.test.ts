import assert from "node:assert/strict";
import test from "node:test";
import { androidRelease } from "../lib/androidRelease";

test("website download points to the current signed Android Beta 4.8 release", () => {
  assert.equal(androidRelease.displayName, "Beta 4.8");
  assert.equal(androidRelease.versionName, "2.7.0-beta.4.8");
  assert.equal(androidRelease.versionCode, 36);
  assert.equal(androidRelease.applicationId, "com.credisafe.mobile");
  assert.equal(
    androidRelease.apkUrl,
    "https://github.com/18-monarch/CrediSafeAndroid/releases/download/v2.7.0-beta.4.8/CrediSafe-2.7.0-beta.4.8.apk",
  );
  assert.equal(
    androidRelease.releaseUrl,
    "https://github.com/18-monarch/CrediSafeAndroid/releases/tag/v2.7.0-beta.4.8",
  );
  assert.equal(
    androidRelease.checksumsUrl,
    "https://github.com/18-monarch/CrediSafeAndroid/releases/download/v2.7.0-beta.4.8/SHA256SUMS.txt",
  );
});

test("website keeps the immediately previous in-place update release available", () => {
  assert.equal(androidRelease.previousVersionName, "2.7.0-beta.4.7");
  assert.equal(
    androidRelease.previousReleaseUrl,
    "https://github.com/18-monarch/CrediSafeAndroid/releases/tag/v2.7.0-beta.4.7",
  );
});
