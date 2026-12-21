import { argon2id } from 'hash-wasm';
import * as openpgp from 'openpgp';
const ARGON2_DEFAULTS = {
  memoryCost: 65536, // 64 Mo RAM
  timeCost: 3,       // 3 iterations
  parallelism: 4,    // 4 threads
  hashLength: 32     // 256 bits
};

export async function unlockPrivateKey(record: KeyRecord, passphrase: string): Promise<string> {
  // 1. Dérivation de la clé de déballage pour la clé PGP
  console.log('Unlocking private key for record ID:', record.id);
  let masterKey: CryptoKey | undefined;
  let PGPWrappingKey: CryptoKey | undefined;
  let aesKey: CryptoKey | undefined;
  let hmacKey: CryptoKey | undefined;

  if(record.argon2Params !== undefined) {
    masterKey = (await deriveMasterHkdfKey(passphrase, record.salt, {
        ...ARGON2_DEFAULTS,
        ...record.argon2Params
      })).key;

    PGPWrappingKey = await deriveSubKey(masterKey, 'pgp-wrapping-key');
  }else{//legacy path for existing keys without argon2Params
    console.warn('Legacy key derivation needed used for record ID. But it nos supported anymore', record.id);
    throw new Error('Legacy key derivation is not supported anymore');
  }

  let rawTextBytes: ArrayBuffer;
  try {
    rawTextBytes = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: record.iv },
      PGPWrappingKey,
      record.encryptedPrivateKey
    );
  } catch {
    throw new Error('Incorrect passphrase');
  }

  const armoredPrivateKeyText = new TextDecoder().decode(rawTextBytes);
  const parsedKey = await openpgp.readKey({ armoredKey: armoredPrivateKeyText });
  let openPgpPrivateKey = parsedKey as openpgp.PrivateKey;

  if (!openPgpPrivateKey.isDecrypted()) {
    try {
      openPgpPrivateKey = await openpgp.decryptKey({
        privateKey: openPgpPrivateKey,
        passphrase
      });
    } catch (err: any) {
      throw new Error(`Failed to decrypt internal OpenPGP packets: ${err.message}`);
    }
  }

  return openPgpPrivateKey.armor();
}
export interface KeyRecord {
  id: string;
  email: string;// = emails[0], default email
  // Every email User ID of the key, lowercased (`email` is the first one).
  // Records imported before it existed lack it: see keyRecordEmails().
  emails?: string[];
  accountId?: string;
  publicKey: string;
  encryptedPrivateKey: ArrayBuffer; 
  salt: ArrayBuffer;                
  iv: ArrayBuffer;                  
  kdfIterations: number;//used for legacy PBKDF2 key derivation
  webauthn?: {
    credentialId: ArrayBuffer;     
    encryptedPassphrase: ArrayBuffer; 
    iv: ArrayBuffer;               
  };
  issuer: string;
  subject: string;
  serialNumber: string;
  notBefore: string;
  fingerprint: string;
  algorithm: string;
  capabilities: {
    canSign: boolean;
    canEncrypt: boolean;
  };
  default?: boolean;
  main?: boolean;
  recovery?: boolean;
  recoverable?: boolean;
  aesSalt?: ArrayBuffer;
  argon2Params?: {
    memoryCost: number; // ex: 65536 (64 MB)
    timeCost: number;   // ex: 3
    parallelism: number;// ex: 4
  };
  serverSide?: boolean;
}

async function deriveMasterHkdfKey(
  passphrase: string,
  salt: ArrayBuffer,
  params = ARGON2_DEFAULTS,
  extractable = false
): Promise<{ key: CryptoKey; rawBytes: Uint8Array }> {
  const rawKeyBytes = await argon2id({
    password: passphrase,
    salt: new Uint8Array(salt),
    parallelism: params.parallelism,
    iterations: params.timeCost,
    memorySize: params.memoryCost,
    hashLength: params.hashLength,
    outputType: 'binary',
  });

  const rawBytes = new Uint8Array(rawKeyBytes);

  const key = await crypto.subtle.importKey(
    'raw',
    rawBytes,
    { name: 'HKDF' },
    extractable,
    ['deriveKey', 'deriveBits']
  );

  return { key, rawBytes };
}

async function deriveSubKey(
  masterHkdfKey: CryptoKey,
  infoString: string,
  hmac: boolean = false
): Promise<CryptoKey> {
  const encoder = new TextEncoder();

  const keyAlgorithm: AesKeyGenParams | HmacImportParams = hmac
    ? { name: 'HMAC', hash: 'SHA-256', length: 256 }
    : { name: 'AES-GCM', length: 256 };

  const keyUsages: KeyUsage[] = hmac 
    ? ['sign'] 
    : ['encrypt', 'decrypt'];

  return crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: new Uint8Array(0), 
      info: encoder.encode(infoString)
    },
    masterHkdfKey,
    keyAlgorithm,
    false,
    keyUsages
  );
}

 async function clearArmoredPrivateKeyToPrivateKey(armoredKey: string): Promise<openpgp.PrivateKey> {
 return  await openpgp.readKey({ 
        armoredKey: armoredKey 
      }) as openpgp.PrivateKey;
}

export async function decryptMessage(message: string, privateKey: string): Promise<string> { 
    const privateKeyObj = await clearArmoredPrivateKeyToPrivateKey(privateKey);
    const parsedMessage = await openpgp.readMessage({ armoredMessage: message });
    const decrypted = await openpgp.decrypt({ message: parsedMessage, decryptionKeys: [privateKeyObj] });
    return decrypted.data as string;
} 