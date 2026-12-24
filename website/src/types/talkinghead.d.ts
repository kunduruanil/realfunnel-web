declare module "@met4citizen/talkinghead" {
  export class TalkingHead {
    constructor(node: HTMLElement, opt?: Record<string, unknown>);
    audioCtx: AudioContext;
    lipsync: Record<string, unknown>;
    isSpeaking: boolean;
    showAvatar(avatar: Record<string, unknown>, onprogress?: (e: ProgressEvent) => void): Promise<void>;
    speakAudio(r: { audio?: AudioBuffer; words?: string[]; wtimes?: number[]; wdurations?: number[] }, opt?: Record<string, unknown>): void;
    stopSpeaking(): void;
    setMood(mood: string): void;
    lookAtCamera(ms: number): void;
    start(): void;
    stop(): void;
  }
}
declare module "@met4citizen/talkinghead/modules/lipsync-en.mjs" {
  export class LipsyncEn {}
}
