module.exports = () => {
  const { expo } = require("./app.json");

  const easGoogleServicesPath = process.env.GOOGLE_SERVICES_JSON;

  // Only set googleServicesFile from EAS file env var.
  // If not present, remove the field to prevent remote build failures.
  if (easGoogleServicesPath) {
    expo.android = {
      ...expo.android,
      googleServicesFile: easGoogleServicesPath,
    };
  } else if (expo.android?.googleServicesFile) {
    const { googleServicesFile, ...restAndroid } = expo.android;
    expo.android = restAndroid;
  }

  return expo;
};
