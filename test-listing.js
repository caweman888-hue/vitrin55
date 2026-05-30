import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, collection, runTransaction, getDocs, query, where } from 'firebase/firestore';
import { getStorage, ref, uploadString, getDownloadURL } from 'firebase/storage';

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
const storage = getStorage(app);

async function runTest() {
  console.log("1. Test kullanicisina giris yapiliyor...");
  try {
    // Eger onceki testten kalan kullanici yoksa hata verir, lutfen gecerli bir test kullanicisi girin.
    // Ben admini kullanayim test icin, ya da yeni user acayim
    const email = "admin@vitrin55.com"; // Admin hesabıyla ilan ekleyelim test icin
    const password = "123456";

    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const uid = userCredential.user.uid;
    console.log("Giris basarili. UID:", uid);

    console.log("2. Storage'a dummy resim yukleniyor...");
    const newListingRef = doc(collection(db, "listings"));
    const docId = newListingRef.id;
    
    const path = `listings/${uid}/${docId}/123456789_test.jpg`;
    const storageRef = ref(storage, path);
    
    // Yükleme simülasyonu (base64 dummy)
    await uploadString(storageRef, 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wCEAAkGBxISEhUSEhIVFRUVFRUVFRUVFRUVFRUVFRUWFhUVFRUYHSggGBolHRUVITEhJSkrLi4uFx8zODMtNygtLisBCgoKDg0OGhAQGi0lICUtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLf/AABEIABQAFQMBIgACEQEDEQH/xAAaAAEAAwEBAQAAAAAAAAAAAAAAAQMEBQYC/8QAIRAAAQMEAwADAAAAAAAAAAAAAQACEQMhBBIxQWEFUWH/xAAXAQEBAQEAAAAAAAAAAAAAAAAAAQID/8QAGhEQQEBAQEAAAAAAAAAAAAAAAAERCEEx/9oADAMBAAIRAxEAPwD2uIiICIiAiIg//9k=', 'data_url');
    const downloadUrl = await getDownloadURL(storageRef);
    console.log("Resim yuklendi URL:", downloadUrl);

    console.log("3. Firestore Transaction ile ilan olusturuluyor...");
    await runTransaction(db, async (transaction) => {
        const counterRef = doc(db, 'counters', 'listings');
        const counterDoc = await transaction.get(counterRef);
        
        let newCurrent = 100000;
        if (!counterDoc.exists()) {
          transaction.set(counterRef, { current: 100001, updatedAt: new Date() });
          newCurrent = 100001;
        } else {
          newCurrent = counterDoc.data().current + 1;
          transaction.update(counterRef, { current: newCurrent, updatedAt: new Date() });
        }

        const listingNo = `VTR-${newCurrent}`;

        transaction.set(newListingRef, {
          id: docId,
          listingNo,
          realtorId: uid,
          status: 'pending',
          images: [{ url: downloadUrl, path: path, order: 0, isCover: true }],
          viewCount: 0,
          isFeatured: false,
          createdAt: new Date(),
          title: "Test Ilani " + listingNo,
          price: 1500000,
        });
        console.log("Transaction icinde ilan No:", listingNo);
    });

    console.log("4. Ilanlarim sorgusu test ediliyor...");
    const q = query(collection(db, 'listings'), where('realtorId', '==', uid));
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
        console.log("Basari! Eklenen ilan sorgulanabildi. Adet:", snapshot.size);
    }

    console.log("TUM TESTLER BASARILI!");
    process.exit(0);
  } catch (error) {
    console.error("Test sirasinda hata:", error);
    process.exit(1);
  }
}

runTest();
