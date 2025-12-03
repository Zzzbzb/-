import { GoogleGenAI, LiveServerMessage, Modality, FunctionDeclaration, Type } from '@google/genai';
import { InteractionState } from '../types';

export class GeminiService {
  private client: GoogleGenAI;
  private session: any; // Using any for the session object as it's dynamically typed in the SDK
  private onInteractionUpdate: (state: InteractionState) => void;
  private isConnected: boolean = false;

  constructor(apiKey: string, onUpdate: (state: InteractionState) => void) {
    this.client = new GoogleGenAI({ apiKey });
    this.onInteractionUpdate = onUpdate;
  }

  async connect() {
    if (this.isConnected) return;

    // Define the tool for the model to call
    const updateParticlesTool: FunctionDeclaration = {
      name: 'updateParticles',
      description: 'Update the 3D particle system based on user gestures.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          scale: {
            type: Type.NUMBER,
            description: 'Target scale. 0.3 = Contract/Grab. 2.0 = Expand/Open.',
          },
          dispersion: {
            type: Type.NUMBER,
            description: '0.0 = Stable. 1.0 = Explode/Shake (Triggered by head shake).',
          },
        },
        required: ['scale', 'dispersion'],
      },
    };

    const config = {
      model: 'gemini-2.5-flash-native-audio-preview-09-2025',
      config: {
        responseModalities: [Modality.AUDIO], 
        tools: [{ functionDeclarations: [updateParticlesTool] }],
        systemInstruction: `
          MODE: SILENT VISUAL CONTROLLER.
          DO NOT SPEAK. DO NOT GENERATE TEXT.
          
          TASK: Watch the video stream and trigger 'updateParticles' CONSTANTLY based on the user's movements.

          DETECT THESE GESTURES:

          [HAND GESTURES - SCALE]
          1. CLOSED FIST (Grabbing) -> scale: 0.3 (Contract particles)
          2. OPEN PALM (Releasing) -> scale: 2.0 (Expand particles)
          3. NEUTRAL HAND -> scale: 1.0

          [FACE GESTURES - DISPERSION]
          1. SHAKING HEAD (rapidly side-to-side) -> dispersion: 1.0 (Explode/Shake particles)
          2. FACE STILL -> dispersion: 0.0

          PRIORITY:
          - If Head is Shaking, dispersion MUST be 1.0 regardless of hand state.
          - Output tool calls as frequently as possible (every frame if possible).
        `,
      },
    };

    try {
      this.session = await this.client.live.connect({
        ...config,
        callbacks: {
          onopen: () => {
            console.log('Gemini Live Connected');
            this.isConnected = true;
          },
          onmessage: (msg: LiveServerMessage) => {
            this.handleMessage(msg);
          },
          onclose: () => {
            console.log('Gemini Live Closed');
            this.isConnected = false;
          },
          onerror: (err) => {
            console.error('Gemini Live Error', err);
            this.isConnected = false;
          },
        },
      });
    } catch (e) {
      console.error("Failed to connect to Gemini", e);
      throw e;
    }
  }

  private handleMessage(message: LiveServerMessage) {
    if (message.toolCall) {
      for (const fc of message.toolCall.functionCalls) {
        if (fc.name === 'updateParticles') {
          const args = fc.args as any;
          this.onInteractionUpdate({
            scale: typeof args.scale === 'number' ? args.scale : 1,
            dispersion: typeof args.dispersion === 'number' ? args.dispersion : 0,
          });

          // Respond to acknowledge
          this.session.sendToolResponse({
            functionResponses: {
              id: fc.id,
              name: fc.name,
              response: { result: 'ok' },
            },
          });
        }
      }
    }
  }

  async sendFrame(base64Image: string) {
    if (!this.isConnected || !this.session) return;
    
    // We don't wait for response to keep it fast, just fire and forget
    this.session.sendRealtimeInput({
      media: {
        mimeType: 'image/jpeg',
        data: base64Image,
      },
    });
  }

  disconnect() {
    if (this.session) {
      this.isConnected = false;
      // Depending on SDK version, we might not have an explicit close method on the session object yet,
      // but stopping the stream from App.tsx stops the input.
    }
  }
}