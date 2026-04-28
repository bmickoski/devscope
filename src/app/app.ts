import { Component } from '@angular/core';
import { StatsComponent } from './features/stats/stats.component';

@Component({
  selector: 'app-root',
  imports: [StatsComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {}
