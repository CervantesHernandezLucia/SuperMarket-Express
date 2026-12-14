import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { HealthService } from './core/services/health.service';
import { HealthResponse } from './core/models/api.models';

interface NavItem {
  label: string;
  route: string;
  icon: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatTooltipModule,
    MatDividerModule,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  private readonly healthService = inject(HealthService);
  private readonly breakpoints = inject(BreakpointObserver);

  readonly isHandset = signal(false);
  readonly apiStatus = signal<'checking' | 'up' | 'down'>('checking');
  readonly healthInfo = signal<HealthResponse | null>(null);

  readonly navGroups: { title: string; items: NavItem[] }[] = [
    {
      title: 'Operación',
      items: [
        { label: 'Dashboard', route: '/dashboard', icon: 'dashboard' },
        { label: 'Punto de Venta', route: '/pos', icon: 'point_of_sale' },
        { label: 'Historial de Ventas', route: '/ventas', icon: 'receipt_long' },
      ],
    },
    {
      title: 'Catálogos e Inventario',
      items: [
        { label: 'Productos', route: '/productos', icon: 'inventory_2' },
        { label: 'Categorías', route: '/categorias', icon: 'category' },
        { label: 'Proveedores', route: '/proveedores', icon: 'local_shipping' },
        { label: 'Clientes', route: '/clientes', icon: 'groups' },
      ],
    },
    {
      title: 'Servicios',
      items: [
        { label: 'Archivos', route: '/archivos', icon: 'folder_open' },
        { label: 'Notificaciones SMTP', route: '/notificaciones', icon: 'mail' },
      ],
    },
  ];

  ngOnInit(): void {
    this.breakpoints.observe([Breakpoints.Handset, Breakpoints.Small]).subscribe((res) => {
      this.isHandset.set(res.matches);
    });
    this.checkHealth();
  }

  checkHealth(): void {
    this.apiStatus.set('checking');
    this.healthService.check(true).subscribe({
      next: (res) => {
        this.healthInfo.set(res);
        this.apiStatus.set(res.status === 'UP' ? 'up' : 'down');
      },
      error: () => {
        this.healthInfo.set(null);
        this.apiStatus.set('down');
      },
    });
  }
}
