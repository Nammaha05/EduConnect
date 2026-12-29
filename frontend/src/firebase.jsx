import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore, collection, addDoc, query, orderBy, onSnapshot, serverTimestamp } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getMessaging } from "firebase/messaging";
// Your web app's Firebase configuration is pulled from your .env file.
// This is the secure, professional way to handle secret keys.
const firebaseConfig = {
    apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
    authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
    storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.REACT_APP_FIREBASE_APP_ID,
};
 
// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize and export the Firebase services so they can be used throughout the app
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// ✅ Export helpers properly
export { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp };
//BKLM4k5lAAot1RCGpY6VfKy2-1Jz88ICmNbj-W9R8YKbuaKTnh2rjJ2DaHhNyteC5P8ByfTpjl_lVyQkFW0AS2U
