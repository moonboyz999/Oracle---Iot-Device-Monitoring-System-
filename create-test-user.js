// Simple script to create a test user in Firebase
import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyC9mipoo8TnXhUQsMFm8UDGfj1e3PTWLvc",
  authDomain: "oracle-8eebf.firebaseapp.com",
  projectId: "oracle-8eebf",
  storageBucket: "oracle-8eebf.firebasestorage.app",
  messagingSenderId: "309480069747",
  appId: "1:309480069747:web:e33cc5e72115a9cc5c2806",
  measurementId: "G-4XD6DGZBZM"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function createTestUser() {
  try {
    console.log('Creating test user...');
    
    // Create Firebase auth user
    const userCredential = await createUserWithEmailAndPassword(auth, 'amy@test.com', 'password123');
    const user = userCredential.user;
    
    console.log('✅ Firebase auth user created:', user.uid);
    
    // Create user document in Firestore
    await setDoc(doc(db, 'users', user.uid), {
      name: 'Amy Test',
      username: 'amy',
      email: 'amy@test.com',
      userId: 'amy',
      role: 'admin',
      status: 'active',
      assignedRooms: [],
      createdAt: new Date(),
      updatedAt: new Date()
    });
    
    console.log('✅ User document created in Firestore');
    console.log('🎯 Login details:');
    console.log('   userID: amy');
    console.log('   password: password123');
    console.log('   role: admin');
    
  } catch (error) {
    console.error('❌ Error creating test user:', error);
  }
}

createTestUser();