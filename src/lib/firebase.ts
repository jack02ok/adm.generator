import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  User 
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc, 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  where, 
  orderBy,
  deleteDoc,
  updateDoc
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { SessionContext, GeneratedDocument } from '../types';

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

const provider = new GoogleAuthProvider();
// Request Google Workspace scopes
provider.addScope('https://www.googleapis.com/auth/calendar');
provider.addScope('https://www.googleapis.com/auth/drive');
provider.addScope('https://www.googleapis.com/auth/spreadsheets');
provider.addScope('https://www.googleapis.com/auth/documents');
provider.addScope('https://www.googleapis.com/auth/userinfo.email');
provider.addScope('https://www.googleapis.com/auth/userinfo.profile');

// Flag to indicate if we are in the middle of a sign-in flow.
let isSigningIn = false;
// Cache the access token in memory.
let cachedAccessToken: string | null = null;

// Initialize auth state listener. Call this on app load.
export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else {
        // We have a user but no cached token (e.g. on page refresh), 
        // the user will need to click sign-in to get a fresh token.
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

// Must be called from a button click or user interaction
export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  if (isSigningIn) {
    console.warn('Sign-in already in progress, ignoring duplicate request.');
    return null;
  }
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Gagal mendapatkan token akses dari Google Sign-In.');
    }

    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Sign in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

// --- FIRESTORE PERSISTENCE ---

/**
 * Saves the session context for the authenticated user
 */
export const saveUserContext = async (userId: string, context: SessionContext) => {
  try {
    const userDocRef = doc(db, 'session_contexts', userId);
    await setDoc(userDocRef, {
      context,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error saving user context:', error);
    throw error;
  }
};

/**
 * Loads the saved session context for a user
 */
export const loadUserContext = async (userId: string): Promise<SessionContext | null> => {
  try {
    const userDocRef = doc(db, 'session_contexts', userId);
    const docSnap = await getDoc(userDocRef);
    if (docSnap.exists()) {
      return docSnap.data().context as SessionContext;
    }
    return null;
  } catch (error) {
    console.error('Error loading user context:', error);
    return null;
  }
};

/**
 * Saves a generated document to Firestore
 */
export const saveGeneratedDocument = async (
  userId: string, 
  docData: Omit<GeneratedDocument, 'id' | 'userId' | 'createdAt'>
): Promise<string> => {
  try {
    const docsColRef = collection(db, 'documents');
    const docPayload = {
      ...docData,
      userId,
      createdAt: new Date().toISOString()
    };
    const docRef = await addDoc(docsColRef, docPayload);
    return docRef.id;
  } catch (error) {
    console.error('Error saving document:', error);
    throw error;
  }
};

/**
 * Updates an existing document in Firestore
 */
export const updateGeneratedDocument = async (
  docId: string,
  updates: Partial<GeneratedDocument>
) => {
  try {
    const docRef = doc(db, 'documents', docId);
    await updateDoc(docRef, {
      ...updates,
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error updating document:', error);
    throw error;
  }
};

/**
 * Loads all generated documents for a user
 */
export const loadUserDocuments = async (userId: string): Promise<GeneratedDocument[]> => {
  try {
    const docsColRef = collection(db, 'documents');
    const q = query(
      docsColRef, 
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    const querySnapshot = await getDocs(q);
    const documents: GeneratedDocument[] = [];
    querySnapshot.forEach((docSnap) => {
      documents.push({
        id: docSnap.id,
        ...docSnap.data()
      } as GeneratedDocument);
    });
    return documents;
  } catch (error) {
    console.error('Error loading documents:', error);
    return [];
  }
};

/**
 * Deletes a saved document
 */
export const deleteGeneratedDocument = async (docId: string) => {
  try {
    const docRef = doc(db, 'documents', docId);
    await deleteDoc(docRef);
  } catch (error) {
    console.error('Error deleting document:', error);
    throw error;
  }
};
