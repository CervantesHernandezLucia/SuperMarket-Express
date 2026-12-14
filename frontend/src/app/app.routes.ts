import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'dashboard',
    title: 'Dashboard — SuperMarket Express',
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },
  {
    path: 'pos',
    title: 'Punto de Venta — SuperMarket Express',
    loadComponent: () =>
      import('./features/pos/pos.component').then((m) => m.PosComponent),
  },
  {
    path: 'ventas',
    title: 'Historial de Ventas — SuperMarket Express',
    loadComponent: () =>
      import('./features/ventas/ventas.component').then((m) => m.VentasComponent),
  },
  {
    path: 'productos',
    title: 'Productos e Inventario — SuperMarket Express',
    loadComponent: () =>
      import('./features/productos/productos.component').then((m) => m.ProductosComponent),
  },
  {
    path: 'categorias',
    title: 'Categorías — SuperMarket Express',
    loadComponent: () =>
      import('./features/categorias/categorias.component').then((m) => m.CategoriasComponent),
  },
  {
    path: 'proveedores',
    title: 'Proveedores — SuperMarket Express',
    loadComponent: () =>
      import('./features/proveedores/proveedores.component').then((m) => m.ProveedoresComponent),
  },
  {
    path: 'clientes',
    title: 'Clientes — SuperMarket Express',
    loadComponent: () =>
      import('./features/clientes/clientes.component').then((m) => m.ClientesComponent),
  },
  {
    path: 'archivos',
    title: 'Archivos — SuperMarket Express',
    loadComponent: () =>
      import('./features/archivos/archivos.component').then((m) => m.ArchivosComponent),
  },
  {
    path: 'notificaciones',
    title: 'Notificaciones SMTP — SuperMarket Express',
    loadComponent: () =>
      import('./features/notificaciones/notificaciones.component').then(
        (m) => m.NotificacionesComponent
      ),
  },
  { path: '**', redirectTo: 'dashboard' },
];
