import { openDB, IDBPDatabase } from 'idb';
import { Signal, MeshMessage } from '../types';

const DB_NAME = 'disaster_command_db';
const DB_VERSION = 1;

export interface DisasterDB extends IDBPDatabase {
  signals: Signal;
  mesh_messages: MeshMessage;
  logs: { timestamp: string; event: string; data: any };
}

export async function initDB() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('signals')) {
        db.createObjectStore('signals', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('mesh_messages')) {
        db.createObjectStore('mesh_messages', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('logs')) {
        db.createObjectStore('logs', { keyPath: 'timestamp' });
      }
    },
  });
}

export async function saveSignal(signal: Signal) {
  const db = await initDB();
  await db.put('signals', signal);
}

export async function getAllSignals(): Promise<Signal[]> {
  const db = await initDB();
  return db.getAll('signals');
}

export async function saveMeshMessage(msg: MeshMessage) {
  const db = await initDB();
  await db.put('mesh_messages', msg);
}

export async function getUnsyncedMeshMessages(): Promise<MeshMessage[]> {
  const db = await initDB();
  const all = await db.getAll('mesh_messages');
  return all.filter(m => !m.synced);
}

export async function markMeshMessageSynced(id: string) {
  const db = await initDB();
  const msg = await db.get('mesh_messages', id);
  if (msg) {
    msg.synced = true;
    await db.put('mesh_messages', msg);
  }
}

export async function logEvent(event: string, data: any) {
  const db = await initDB();
  await db.put('logs', { timestamp: new Date().toISOString(), event, data });
}

export async function seedInitialData() {
  const db = await initDB();
  const count = await db.count('signals');
  if (count === 0) {
    const mockSignals: Signal[] = [
      {
        id: 's1',
        sourceType: 'social',
        disasterType: 'flood',
        credibilityScore: 85,
        explanation: 'Multiple consistent reports with geotagged photos of rising water levels in the residential district.',
        contradictionFlag: false,
        timestamp: new Date().toISOString(),
        location: { lat: 13.0827, lng: 80.2707 },
        content: 'Water is entering houses in T-Nagar. Need help!',
        usedByAI: true
      },
      {
        id: 's2',
        sourceType: 'social',
        disasterType: 'fire',
        credibilityScore: 30,
        explanation: 'Highly emotional language and lack of specific location details. Contradicts sensor data showing normal temperatures.',
        contradictionFlag: true,
        timestamp: new Date().toISOString(),
        location: { lat: 13.09, lng: 80.28 },
        content: 'THE WHOLE CITY IS ON FIRE!!! RUN FOR YOUR LIVES!!!',
        usedByAI: false
      },
      {
        id: 's3',
        sourceType: 'sensor',
        disasterType: 'earthquake',
        credibilityScore: 95,
        explanation: 'Direct telemetry from seismic sensor station 4B. High confidence reading.',
        contradictionFlag: false,
        timestamp: new Date().toISOString(),
        location: { lat: 13.07, lng: 80.25 },
        content: 'Seismic activity detected: Magnitude 4.2',
        usedByAI: true
      }
    ];
    for (const s of mockSignals) {
      await db.put('signals', s);
    }
  }
}
