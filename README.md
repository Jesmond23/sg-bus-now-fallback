# Sample Snack app

Open the `App.js` file to start writing some code. You can preview the changes directly on your phone or tablet by scanning the **QR code** or use the iOS or Android emulators. When you're done, click **Save** and share the link!

When you're ready to see everything that Expo provides (or if you want to use your own editor) you can **Download** your project and use it with [expo cli](https://docs.expo.dev/get-started/installation/#expo-cli)).

All projects created in Snack are publicly available, so you can easily share the link to this project via link, or embed it on a web page with the `<>` button.

If you're having problems, you can tweet to us [@expo](https://twitter.com/expo) or ask in our [forums](https://forums.expo.dev/c/expo-dev-tools/61) or [Discord](https://chat.expo.dev/).

Snack is Open Source. You can find the code on the [GitHub repo](https://github.com/expo/snack).



1) Requirements

- Node.js 18+ and npm or yarn
- Expo CLI (use `npx expo start` or install globally)
- Expo Go app on a phone, or Android/iOS emulator/simulator
- Internet access (for APIs and hosted JSON)

Setup & Run


# Install dependencies
npm install

# Add your LTA key
# Create a file at the project root named: apikey.js
# Contents:
#   const LTA_API_Key = "<YOUR_LTA_DATAMALL_ACCOUNT_KEY>";
#   export default LTA_API_Key;

# Start the app
npm start
# or
npx expo start

Running Tests

npm test
# CI-style single run:
npm test -- --ci --runInBand