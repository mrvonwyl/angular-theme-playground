import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ShellComponent } from './layout/shell/shell.component';
import { StackDemoComponent } from './feature/stack-demo/stack-demo.component';

@Component({
  selector: 'app-root',
  imports: [ShellComponent, StackDemoComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly title = signal('css-stack');
}
