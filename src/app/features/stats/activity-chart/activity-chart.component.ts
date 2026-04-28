import { Component, DestroyRef, ElementRef, effect, inject, input, viewChild } from '@angular/core';
import { ChartService } from '../../../core/services/chart.service';
import type { ManagedChart } from '../../../core/services/chart.service';
import type { CommitDayTotal } from '../../../core/services/github.service';

@Component({
  selector: 'app-activity-chart',
  template: `
    <article class="panel">
      <header>
        <p>Commits</p>
        <h2>Top repo activity</h2>
      </header>
      <div class="chart-box"><canvas #chartCanvas aria-label="Commit activity by day of week"></canvas></div>
    </article>
  `,
  styles: `
    .panel { min-height: 24rem; border: 1px solid var(--border); border-radius: 1.5rem; padding: 1.25rem; background: var(--surface); }
    header p { margin: 0; color: var(--accent); font-size: 0.78rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; }
    h2 { margin: 0.25rem 0 1rem; font-size: 1.15rem; }
    .chart-box { height: 19rem; }
  `,
})
export class ActivityChartComponent {
  readonly activity = input.required<readonly CommitDayTotal[]>();

  private readonly chartService = inject(ChartService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('chartCanvas');
  private chart: ManagedChart | null = null;

  private readonly renderChart = effect(() => {
    const canvas = this.canvas();
    const activity = this.activity();

    this.chartService.destroy(this.chart);
    this.chart = null;

    if (canvas && activity.length > 0) {
      this.chart = this.chartService.createBarChart(
        canvas.nativeElement,
        activity.map((day) => ({ label: day.day, value: day.commits })),
      );
    }
  });

  private readonly destroyChart = this.destroyRef.onDestroy(() => this.chartService.destroy(this.chart));
}
