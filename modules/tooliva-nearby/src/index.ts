import { EventEmitter, requireNativeModule, type EventSubscription } from 'expo-modules-core';

type Events = {
  onEndpointFound: (e: { id: string; name: string }) => void;
  onEndpointLost: (e: { id: string }) => void;
  onInvite: (e: { id: string; name: string }) => void;
  onConnected: (e: { id: string }) => void;
  onDisconnected: (e: { id: string }) => void;
  onMeta: (e: { id: string; meta: string }) => void;
  onFileReceived: (e: { id: string; path: string }) => void;
  onProgress: (e: { id: string; percent: number }) => void;
  onError: (e: { id?: string; message: string }) => void;
};

type NativeModule = {
  startAdvertising(name: string): Promise<boolean>;
  startHotspot(): Promise<{ ssid: string; password: string; port: number }>;
  stopHotspot(): Promise<void>;
  joinHotspot(ssid: string, password: string, port: number): Promise<boolean>;
  startDiscovery(): Promise<boolean>;
  stopAll(): Promise<void>;
  requestConnection(name: string, endpointId: string): Promise<boolean>;
  acceptConnection(endpointId: string): Promise<boolean>;
  rejectConnection(endpointId: string): Promise<boolean>;
  disconnect(endpointId: string): Promise<void>;
  sendVideo(endpointId: string, meta: string, path: string): Promise<boolean>;
  saveToFolder(tempPath: string, treeUri: string, displayName: string): Promise<string>;
};

const native = requireNativeModule<NativeModule>('ToolivaNearby');
const emitter = new EventEmitter<Events>(native as never);

export const ToolivaNearby = {
  ...native,
  on<K extends keyof Events>(event: K, listener: Events[K]): EventSubscription {
    return emitter.addListener(event, listener as never);
  },
};
