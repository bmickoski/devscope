import { Injectable } from '@angular/core';
import { ArcElement, BarController, BarElement, CategoryScale, Chart, DoughnutController, Legend, LinearScale, Tooltip } from 'chart.js';
import type { ChartConfiguration } from 'chart.js';

export interface ChartPoint {
  readonly label: string;
  readonly value: number;
}

export interface ManagedChart {
  destroy(): void;
}

@Injectable({ providedIn: 'root' })
export class ChartService {
  private static registered = false;
  private readonly palette = ['#3b82f6', '#14b8a6', '#f97316', '#eab308', '#ef4444', '#8b5cf6', '#64748b'];

  createDoughnutChart(canvas: HTMLCanvasElement, points: readonly ChartPoint[]): ManagedChart {
    this.registerChartElements();
    return new Chart(canvas, this.doughnutConfig(points));
  }

  createBarChart(canvas: HTMLCanvasElement, points: readonly ChartPoint[]): ManagedChart {
    this.registerChartElements();
    return new Chart(canvas, this.barConfig(points));
  }

  destroy(chart: ManagedChart | null): void {
    chart?.destroy();
  }

  private registerChartElements(): void {
    if (ChartService.registered) {
      return;
    }

    Chart.register(ArcElement, BarController, BarElement, CategoryScale, DoughnutController, Legend, LinearScale, Tooltip);
    ChartService.registered = true;
  }

  private doughnutConfig(points: readonly ChartPoint[]): ChartConfiguration<'doughnut'> {
    return {
      type: 'doughnut',
      data: {
        labels: points.map((point) => point.label),
        datasets: [
          {
            data: points.map((point) => point.value),
            backgroundColor: this.palette,
            borderWidth: 0,
            hoverOffset: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        resizeDelay: 100,
        cutout: '68%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              boxWidth: 10,
              boxHeight: 10,
              usePointStyle: true,
            },
          },
        },
      },
    };
  }

  private barConfig(points: readonly ChartPoint[]): ChartConfiguration<'bar'> {
    return {
      type: 'bar',
      data: {
        labels: points.map((point) => point.label),
        datasets: [
          {
            data: points.map((point) => point.value),
            backgroundColor: '#3b82f6',
            borderRadius: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        resizeDelay: 100,
        scales: {
          x: { grid: { display: false } },
          y: { beginAtZero: true, ticks: { precision: 0 } },
        },
        plugins: {
          legend: { display: false },
        },
      },
    };
  }
}

