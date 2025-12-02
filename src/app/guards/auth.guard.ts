import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AlertController } from '@ionic/angular';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  constructor(
    private router: Router,
    private alertController: AlertController,
    private authService: AuthService
  ) {}

  async canActivate(): Promise<boolean> {
    // Verificar si hay usuario autenticado en el auth service
    if (this.authService.isAuthenticated()) {
      return true;
    }
    
    // Verificar también en localStorage para compatibilidad
    const usuarioLocal = localStorage.getItem('usuarioActual');
    const registeredUser = localStorage.getItem('registeredUser');
    
    if (usuarioLocal || registeredUser) {
      // Hay datos de usuario, permitir acceso
      return true;
    }
    
    // No autorizado, mostrar alerta y redirigir
    await this.mostrarAlertaNoAutorizado();
    this.router.navigate(['/login']);
    return false;
  }

  private async mostrarAlertaNoAutorizado() {
    const alert = await this.alertController.create({
      header: 'Acceso no autorizado',
      message: 'Debes iniciar sesión para acceder a esta página.',
      buttons: ['Entendido']
    });
    
    await alert.present();
  }
}