import {firebase} from '@react-native-firebase/app';
import '@react-native-firebase/firestore';
import '@react-native-firebase/auth';

// Inisialisasi otomatis menggunakan file google-services.json
const db = firebase.firestore();
const auth = firebase.auth();

export {db, auth};
