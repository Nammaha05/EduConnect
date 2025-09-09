// src/firebase.jsx
import { initializeApp } from "firebase/app";
import { 
  getFirestore, 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  onSnapshot, 
  serverTimestamp 
} from "firebase/firestore"; 
import { getAuth } from "firebase/auth";  
import { getStorage } from "firebase/storage";  
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
    apiKey: "AIzaSyBGVJMDP4OuG3_i8jpo6bYcm639fYbCRaU",
    authDomain: "educonnect-71fe7.firebaseapp.com",
    projectId: "educonnect-71fe7",
    storageBucket: "educonnect-71fe7.firebasestorage.app",
    messagingSenderId: "846623620652",
    appId: "1:846623620652:web:ad7909caf9159fe1699b89",
    measurementId: "G-DXFYT9KZ4H"
  };
  
// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Services
export const db = getFirestore(app);
export const storage = getStorage(app);
export const auth = getAuth(app);
export const storage = getStorage(app);

// ✅ Export helpers properly
export { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp };