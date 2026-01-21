// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { getFirestore, doc, setDoc, getDoc, getDocs, collection, updateDoc, deleteDoc, query, where } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getFunctions } from "firebase/functions";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyC9mipoo8TnXhUQsMFm8UDGfj1e3PTWLvc",
  authDomain: "oracle-8eebf.firebaseapp.com",
  projectId: "oracle-8eebf",
  storageBucket: "oracle-8eebf.firebasestorage.app",
  messagingSenderId: "309480069747",
  appId: "1:309480069747:web:e33cc5e72115a9cc5c2806",
  measurementId: "G-4XD6DGZBZM"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize a secondary app for user creation (to avoid session conflicts)
const secondaryApp = initializeApp(firebaseConfig, 'secondary');

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const functions = getFunctions(app);
export const analytics = getAnalytics(app);

// Secondary auth for user creation
const secondaryAuth = getAuth(secondaryApp);

// UserID-based authentication system
// Email is used internally for Firebase, but userID is the primary identifier
export interface UserAccount {
  id: string;
  name: string;
  username?: string; // Display username for user identification
  email: string; // Internal use for Firebase auth
  userId?: string; // Primary user identifier that users actually use
  role: string;
  phoneNumber?: string; // User's phone number
  position?: string; // User's position/title
  status: 'active' | 'disabled';
  assignedRooms?: string[];
  createdAt: Date;
  updatedAt: Date;
}

// Get user by userID (primary lookup method)
export const getUserByUserId = async (userId: string): Promise<UserAccount | null> => {
  try {
    const usersCollection = collection(db, 'users');
    const q = query(usersCollection, where('userId', '==', userId));
    const snapshot = await getDocs(q);
    
    if (snapshot.empty) {
      console.log('❌ User not found with userID:', userId);
      return null;
    }
    
    const userDoc = snapshot.docs[0];
    const userData = userDoc.data() as any; // Type assertion for Firestore data
    
    return {
      id: userDoc.id,
      name: userData.name || '',
      username: userData.username || '',
      email: userData.email || '',
      userId: userData.userId || '',
      role: userData.role || 'warden',
      phoneNumber: userData.phoneNumber || '',
      position: userData.position || userData.role || '',
      status: userData.status || 'active',
      assignedRooms: userData.assignedRooms || [],
      createdAt: userData.createdAt?.toDate() || new Date(),
      updatedAt: userData.updatedAt?.toDate() || new Date()
    } as UserAccount;
  } catch (error) {
    console.error('❌ Error fetching user by userID:', error);
    throw error;
  }
};

// Create user account with userID as primary identifier
export const createUserAccountWithUserId = async (userData: {
  name: string;
  username?: string; // Optional username
  userId: string; // Primary identifier
  email: string; // Internal for Firebase auth
  password: string;
  role: string;
  assignedRooms?: string[];
}): Promise<UserAccount> => {
  try {
    // Check if userID already exists
    const existingUser = await getUserByUserId(userData.userId);
    if (existingUser) {
      throw new Error(`User ID '${userData.userId}' already exists`);
    }
    
    // Create Firebase auth user with email
    const userCredential = await createUserWithEmailAndPassword(secondaryAuth, userData.email, userData.password);
    const firebaseUser = userCredential.user;
    
    const now = new Date();
    const newUser: UserAccount = {
      id: firebaseUser.uid,
      name: userData.name,
      username: userData.username || '',
      email: userData.email,
      userId: userData.userId,
      role: userData.role,
      status: 'active',
      assignedRooms: userData.assignedRooms || [],
      createdAt: now,
      updatedAt: now
    };

    await setDoc(doc(db, 'users', firebaseUser.uid), {
      ...newUser,
      createdAt: now,
      updatedAt: now
    });
    
    console.log('✅ User created with userID:', userData.userId);
    return newUser;
  } catch (error) {
    console.error('❌ Error creating user account:', error);
    throw error;
  }
};

// Block Management Functions
export interface HostelBlock {
  id: string;
  name: string;
  rooms: number;
  warden: string;
  status: 'active' | 'inactive';
  createdAt: Date;
  updatedAt: Date;
}

// Create new block
export const createBlock = async (blockData: {
  name: string;
  rooms: number;
  warden?: string;
  status?: 'active' | 'inactive';
}): Promise<HostelBlock> => {
  try {
    const blockId = doc(collection(db, 'blocks')).id;
    const now = new Date();
    
    const block: HostelBlock = {
      id: blockId,
      name: blockData.name,
      rooms: blockData.rooms,
      warden: blockData.warden || 'Unassigned',
      status: blockData.status || 'active',
      createdAt: now,
      updatedAt: now
    };

    await setDoc(doc(db, 'blocks', blockId), {
      ...block,
      createdAt: now,
      updatedAt: now
    });
    
    console.log('✅ Block created successfully:', block);
    return block;
  } catch (error) {
    console.error('❌ Error creating block:', error);
    throw error;
  }
};

// Get all blocks
export const getAllBlocks = async (): Promise<HostelBlock[]> => {
  try {
    const blocksCollection = collection(db, 'blocks');
    const snapshot = await getDocs(blocksCollection);
    
    const blocks = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        name: data.name,
        rooms: data.rooms,
        warden: data.warden,
        status: data.status,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date()
      } as HostelBlock;
    });
    
    console.log('📋 Retrieved blocks from Firebase:', blocks.length);
    return blocks;
  } catch (error) {
    console.error('❌ Error fetching blocks:', error);
    throw error;
  }
};

// Update block
export const updateBlock = async (blockId: string, updates: Partial<HostelBlock>): Promise<void> => {
  try {
    const blockRef = doc(db, 'blocks', blockId);
    await updateDoc(blockRef, {
      ...updates,
      updatedAt: new Date()
    });
    
    console.log('✅ Block updated successfully:', blockId);
  } catch (error) {
    console.error('❌ Error updating block:', error);
    throw error;
  }
};

// Delete block
export const deleteBlock = async (blockId: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, 'blocks', blockId));
    console.log('✅ Block deleted successfully:', blockId);
  } catch (error) {
    console.error('❌ Error deleting block:', error);
    throw error;
  }
};

// Initialize default blocks if none exist
export const initializeDefaultBlocks = async (): Promise<void> => {
  try {
    const existingBlocks = await getAllBlocks();
    
    if (existingBlocks.length === 0) {
      console.log('📦 Initializing default blocks...');
      
      const defaultBlocks = [
        { name: 'Block A', rooms: 48, warden: 'Unassigned', status: 'active' as const },
        { name: 'Block B', rooms: 52, warden: 'Unassigned', status: 'active' as const },
        { name: 'Block C', rooms: 36, warden: 'Unassigned', status: 'inactive' as const },
        { name: 'Block D', rooms: 44, warden: 'Unassigned', status: 'active' as const },
      ];
      
      await Promise.all(
        defaultBlocks.map(block => createBlock(block))
      );
      
      console.log('✅ Default blocks initialized');
    }
  } catch (error) {
    console.error('❌ Error initializing default blocks:', error);
  }
};

// Create new user account
export const createUserAccount = async (userData: {
  name: string;
  username?: string;
  email: string;
  password: string;
  role: string;
  assignedRooms?: string[];
}): Promise<UserAccount> => {
  try {
    // Store current admin user credentials to re-authenticate later
    const currentUser = auth.currentUser;
    const currentUserEmail = currentUser?.email;
    
    if (!currentUser || !currentUserEmail) {
      throw new Error('Admin must be logged in to create users');
    }

    console.log('👤 Current admin:', currentUserEmail);
    console.log('🔨 Creating new user:', userData.email);

    // Use secondary auth instance to create user without affecting admin session
    const userCredential = await createUserWithEmailAndPassword(
      secondaryAuth,
      userData.email,
      userData.password
    );

    const firebaseUser = userCredential.user;
    const now = new Date();

    // Create user document in Firestore
    const newUser: UserAccount = {
      id: firebaseUser.uid,
      name: userData.name,
      username: userData.username || '',
      email: userData.email,
      role: userData.role,
      status: 'active',
      assignedRooms: userData.assignedRooms || [],
      createdAt: now,
      updatedAt: now
    };

    // Save to Firestore
    await setDoc(doc(db, 'users', firebaseUser.uid), newUser);
    
    // Sign out from secondary auth to clean up
    await signOut(secondaryAuth);
    
    console.log('✅ New user account created:', userData.email);
    console.log('💾 User data saved to Firestore');
    console.log('🔒 Admin session preserved:', currentUserEmail);
    console.log('🧹 Secondary auth session cleaned up');

    return newUser;
  } catch (error) {
    console.error('❌ Error creating user:', error);
    // Clean up secondary auth session on error
    try {
      await signOut(secondaryAuth);
    } catch (signOutError) {
      console.warn('⚠️ Could not clean up secondary auth session:', signOutError);
    }
    throw error;
  }
};

// Get all users
export const getAllUsers = async (): Promise<UserAccount[]> => {
  try {
    const usersSnapshot = await getDocs(collection(db, 'users'));
    return usersSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date(),
      updatedAt: doc.data().updatedAt?.toDate() || new Date()
    })) as UserAccount[];
  } catch (error) {
    console.error('Error getting users:', error);
    throw error;
  }
};

// Update user
export const updateUserAccount = async (userId: string, updates: Partial<UserAccount>): Promise<void> => {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      ...updates,
      updatedAt: new Date()
    });
  } catch (error) {
    console.error('Error updating user:', error);
    throw error;
  }
};

// Update user password
export const updateUserPassword = async (userId: string, newPassword: string): Promise<void> => {
  try {
    console.log('🔐 Password update requested for user:', userId);
    
    // IMPORTANT: This is a demo implementation
    // In a real production system, you would need one of these approaches:
    
    // OPTION 1: Firebase Admin SDK (Server-side)
    // This would require a backend API endpoint that uses Firebase Admin SDK:
    // await admin.auth().updateUser(userId, { password: newPassword });
    
    // OPTION 2: Force user to reset password on next login
    // This is more secure - user gets email to set their own password
    
    // OPTION 3: Generate temporary password and force reset
    // Create temp password, email it to user, force change on login
    
    // For demo purposes, we'll:
    // 1. Log the password change request
    // 2. Mark user as requiring password reset
    // 3. Update timestamp for audit trail
    
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      passwordUpdateRequested: true,
      passwordUpdated: new Date(),
      requiresPasswordReset: true,
      updatedAt: new Date(),
      // In production, you might store a secure hash here
      // But NEVER store the plain text password
    });
    
    console.log('✅ Password update request logged and user flagged for password reset');
    console.log('📧 In production: User would receive email to set new password');
    
    // In a real system, you would also:
    // - Send email to user with password reset link
    // - Log this action in an admin audit trail
    // - Possibly force user logout on next session
    
  } catch (error) {
    console.error('❌ Error updating user password:', error);
    throw error;
  }
};

// Delete user
export const deleteUserAccount = async (userId: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, 'users', userId));
  } catch (error) {
    console.error('Error deleting user:', error);
    throw error;
  }
};

// Assign rooms to user
export const assignRoomsToUser = async (userId: string, roomIds: string[]): Promise<void> => {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      assignedRooms: roomIds,
      updatedAt: new Date()
    });
    console.log(`✅ Assigned ${roomIds.length} rooms to user ${userId}`);
  } catch (error) {
    console.error('Error assigning rooms to user:', error);
    throw error;
  }
};

// Get user's assigned rooms
export const getUserAssignedRooms = async (userId: string): Promise<string[]> => {
  try {
    const userDoc = await getDoc(doc(db, 'users', userId));
    if (userDoc.exists()) {
      const userData = userDoc.data() as UserAccount;
      return userData.assignedRooms || [];
    }
    return [];
  } catch (error) {
    console.error('Error getting user assigned rooms:', error);
    return [];
  }
};

// Get system settings
export const getSystemSettings = async (): Promise<any> => {
  try {
    const settingsDoc = await getDoc(doc(db, 'systemSettings', 'general'));
    if (settingsDoc.exists()) {
      return settingsDoc.data();
    }
    return {
      notifications: true,
      autoBackup: true,
      maintenanceMode: false,
      dataRetentionPeriod: '12',
      maxLoginAttempts: '5'
    };
  } catch (error) {
    console.error('Error getting system settings:', error);
    return {
      notifications: true,
      autoBackup: true,
      maintenanceMode: false,
      dataRetentionPeriod: '12',
      maxLoginAttempts: '5'
    };
  }
};

export default app;