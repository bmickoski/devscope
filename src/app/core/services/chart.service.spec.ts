import { TestBed } from '@angular/core/testing';
import { Chart } from 'chart.js';
import type { Mock } from 'vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChartPoint, ChartService, ManagedChart } from './chart.service';

vi.mock('chart.js', () => {
  const chartConstructor = Object.assign(
    vi.fn(function MockChart() {
      return { destroy: vi.fn() };
    }),
    { register: vi.fn() },
  );

  return {
    ArcElement: vi.fn(),
    BarController: vi.fn(),
    BarElement: vi.fn(),
    CategoryScale: vi.fn(),
    Chart: chartConstructor,
    DoughnutController: vi.fn(),
    Legend: vi.fn(),
    LinearScale: vi.fn(),
    Tooltip: vi.fn(),
  };
});

interface ChartConfigSnapshot {
  readonly type: string;
  readonly data: {
    readonly labels: readonly string[];
    readonly datasets: readonly [
      {
        readonly data: readonly number[];
      },
    ];
  };
}

const chartConstructorMock = Chart as unknown as Mock;

const getLastChartConfig = (): ChartConfigSnapshot => {
  const call = chartConstructorMock.mock.calls.at(-1);
  expect(call).toBeDefined();

  const config = call?.[1] as ChartConfigSnapshot | undefined;
  expect(config).toBeDefined();

  if (!config) {
    throw new Error('Chart config was not captured.');
  }

  return config;
};

describe('ChartService', () => {
  let service: ChartService;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [ChartService] });
    service = TestBed.inject(ChartService);
    canvas = document.createElement('canvas');
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('createDoughnutChart', () => {
    it('calls Chart with a doughnut config and returns a destroyable chart', () => {
      const points: readonly ChartPoint[] = [
        { label: 'TypeScript', value: 700 },
        { label: 'JavaScript', value: 300 },
      ];

      const chart = service.createDoughnutChart(canvas, points);
      const config = getLastChartConfig();

      expect(chartConstructorMock).toHaveBeenCalledWith(canvas, expect.objectContaining({ type: 'doughnut' }));
      expect(config.type).toBe('doughnut');
      expect(config.data.labels).toEqual(['TypeScript', 'JavaScript']);
      expect(config.data.datasets[0].data).toEqual([700, 300]);
      expect(chart.destroy).toEqual(expect.any(Function));
    });
  });

  describe('createBarChart', () => {
    it('calls Chart with a bar config and returns a destroyable chart', () => {
      const points: readonly ChartPoint[] = [
        { label: 'Sun', value: 2 },
        { label: 'Mon', value: 5 },
      ];

      const chart = service.createBarChart(canvas, points);
      const config = getLastChartConfig();

      expect(chartConstructorMock).toHaveBeenCalledWith(canvas, expect.objectContaining({ type: 'bar' }));
      expect(config.type).toBe('bar');
      expect(config.data.labels).toEqual(['Sun', 'Mon']);
      expect(config.data.datasets[0].data).toEqual([2, 5]);
      expect(chart.destroy).toEqual(expect.any(Function));
    });
  });

  describe('destroy', () => {
    it('calls destroy on the chart instance', () => {
      const destroy = vi.fn();
      const chart: ManagedChart = { destroy };

      service.destroy(chart);

      expect(destroy).toHaveBeenCalledOnce();
    });

    it('handles null and undefined without throwing', () => {
      expect(() => service.destroy(null)).not.toThrow();
      const undefinedChart = undefined as unknown as ManagedChart | null;

      expect(() => service.destroy(undefinedChart)).not.toThrow();
    });
  });
});



