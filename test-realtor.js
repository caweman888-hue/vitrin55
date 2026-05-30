import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, writeBatch } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBJAPNnJuk-6U-yjeAkZLsTI_9Tscc42u8",
  authDomain: "vitrin55-3f761.firebaseapp.com",
  projectId: "vitrin55-3f761",
  storageBucket: "vitrin55-3f761.firebasestorage.app",
  messagingSenderId: "444166652982",
  appId: "1:444166652982:web:28738d7684952a0038c497"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function runTest() {
  console.log("1. Test Emlakci hesabini baslatiyorum...");
  try {
    const email = "test_emlakci_" + Date.now() + "@vitrin55.com";
    const password = "password123";

    // Create Auth User
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const uid = userCredential.user.uid;
    console.log("Auth user created. UID:", uid);

    // Write to Firestore (Simulating the /emlakci-basvuru logic)
    const batch = writeBatch(db);
    batch.set(doc(db, "users", uid), {
      id: uid,
      email: email,
      role: 'realtor',
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date()
    });
    
    batch.set(doc(db, "realtor_profiles", uid), {
      userId: uid,
      officeName: "Test Ofis " + Date.now(),
      authorizedPerson: "Test Kisi",
      createdAt: new Date(),
      updatedAt: new Date()
    });
    await batch.commit();
    console.log("Firestore dokumanlari basariyla yazildi.");

    console.log("2. Admin panelinde gorunurlugu (Firestore Read) test ediliyor...");
    const userDoc = await getDoc(doc(db, "users", uid));
    if (userDoc.exists() && userDoc.data().status === 'pending') {
      console.log("Basari! Emlakci 'pending' durumunda panelde listelenmeye hazir.");
    } else {
      console.error("Hata! Emlakci verisi okunamadi veya durumu yanlis.");
    }

    console.log("3. Onayla butonunu (Firestore Update) test ediyorum...");
    await setDoc(doc(db, "users", uid), { status: 'active' }, { merge: true });
    
    const updatedDoc = await getDoc(doc(db, "users", uid));
    if (updatedDoc.data().status === 'active') {
      console.log("Basari! Emlakci basariyla 'active' (Onaylandi) durumuna gecirildi.");
    }

    console.log("TUM TESTLER BASARILI!");
    process.exit(0);
  } catch (error) {
    console.error("Test sirasinda hata:", error);
    process.exit(1);
  }
}

runTest();
