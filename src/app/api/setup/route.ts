import { NextResponse } from 'next/server';
import { db, auth } from '@/lib/firebase';
import { collection, query, where, getDocs, doc, setDoc, addDoc } from 'firebase/firestore';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { COLLECTIONS } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const { secret } = await request.json();

    if (secret !== process.env.SETUP_SECRET) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminEmail || !adminPassword) {
      return NextResponse.json({ error: 'Admin credentials not configured in env' }, { status: 500 });
    }

    const usersRef = collection(db, COLLECTIONS.USERS);
    const q = query(usersRef, where('role', '==', 'admin'));
    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
      return NextResponse.json({ message: 'Admin already exists. Setup skipped.' });
    }

    // 1. Firebase Auth üzerinde kullanıcı oluştur
    const userCredential = await createUserWithEmailAndPassword(auth, adminEmail, adminPassword);
    const uid = userCredential.user.uid;

    // 2. Firestore üzerinde kullanıcı belgesi oluştur
    const newAdminRef = doc(usersRef, uid);
    await setDoc(newAdminRef, {
      id: uid,
      email: adminEmail,
      role: 'admin',
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // 3. Create Site Settings
    const settingsRef = doc(collection(db, COLLECTIONS.SITE_SETTINGS), 'main');
    await setDoc(settingsRef, {
      siteName: 'Vitrin55',
      heroTitle: 'Samsun\'un Yeni Nesil Emlak Vitrini',
      heroDescription: 'En güncel ve güvenilir emlak ilanları Vitrin55\'te.',
      primaryColor: '#3b82f6',
      updatedAt: new Date(),
    });

    // 4. Create Location Data
    const districtsData = [
      {
        name: 'Atakum',
        neighborhoods: ['Cumhuriyet', 'Mimarsinan', 'Yeni Mahalle', 'Büyükkolpınar', 'Atakent']
      },
      {
        name: 'İlkadım',
        neighborhoods: ['Kılıçdede', 'Bahçelievler', 'Adalet', 'Zafer', 'Kadıköy']
      }
    ];

    const districtsRef = collection(db, COLLECTIONS.DISTRICTS);
    const neighborhoodsRef = collection(db, COLLECTIONS.NEIGHBORHOODS);

    for (const district of districtsData) {
      const dRef = doc(districtsRef);
      await setDoc(dRef, { name: district.name, city: 'Samsun' });

      for (const nh of district.neighborhoods) {
        await addDoc(neighborhoodsRef, {
          name: nh,
          districtId: dRef.id,
        });
      }
    }

    return NextResponse.json({ message: 'Setup completed successfully!' });
  } catch (error: any) {
    console.error("Setup error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
