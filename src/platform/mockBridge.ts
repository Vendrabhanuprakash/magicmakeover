export type MockAdScenario = 'success' | 'close' | 'cancel' | 'no-fill' | 'timeout' | 'error';

export interface MockAdOverlayRequest {
  kind: 'interstitial' | 'rewarded';
  placementKey: string;
  resolve: (result: { status: MockAdScenario; rewarded: boolean }) => void;
}

class MockBridgeController {
  private scenario: MockAdScenario = 'success';
  private listener: ((req: MockAdOverlayRequest | null) => void) | null = null;
  private activeTimer: number | null = null;

  public setScenario(scenario: MockAdScenario): void {
    this.scenario = scenario;
  }

  public getScenario(): MockAdScenario {
    return this.scenario;
  }

  public subscribe(fn: (req: MockAdOverlayRequest | null) => void): () => void {
    this.listener = fn;
    return () => {
      if (this.listener === fn) this.listener = null;
    };
  }

  public triggerSimulatedAd(
    kind: 'interstitial' | 'rewarded',
    placementKey: string,
  ): Promise<{ status: MockAdScenario; rewarded: boolean }> {
    return new Promise((resolve) => {
      const scenario = this.scenario;
      if (scenario === 'no-fill') {
        resolve({ status: 'no-fill', rewarded: false });
        return;
      }

      const complete = (outcome: MockAdScenario) => {
        if (this.activeTimer !== null) {
          window.clearTimeout(this.activeTimer);
          this.activeTimer = null;
        }
        this.listener?.(null);
        resolve({
          status: outcome,
          rewarded: kind === 'rewarded' && outcome === 'success',
        });
      };

      this.listener?.({
        kind,
        placementKey,
        resolve: ({ status, rewarded }) => {
          if (this.activeTimer !== null) {
            window.clearTimeout(this.activeTimer);
            this.activeTimer = null;
          }
          this.listener?.(null);
          resolve({ status, rewarded });
        },
      });

      const delay = scenario === 'timeout' ? 1400 : 1000;
      this.activeTimer = window.setTimeout(() => {
        complete(scenario);
      }, delay);
    });
  }
}

export const mockBridgeController = new MockBridgeController();
