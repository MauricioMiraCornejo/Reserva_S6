import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';
import { Storage } from '@ionic/storage-angular';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private usuarioActual: any = null;

  constructor(
    private storage: Storage,
    private router: Router,
    private alertController: AlertController
  ) {
    this.inicializarAuth();
  }

  private async inicializarAuth() {
    try {
      // Inicializar storage
      await this.storage.create();
      
      // Cargar usuario actual
      await this.cargarUsuarioActual();
      
      console.log('AuthService inicializado');
    } catch (error) {
      console.error('Error inicializando AuthService:', error);
    }
  }

  private async cargarUsuarioActual() {
    try {
      // Primero intentar cargar de Ionic Storage
      const usuarioStorage = await this.storage.get('usuarioActual');
      if (usuarioStorage) {
        this.usuarioActual = usuarioStorage;
        console.log('Usuario cargado de Storage:', usuarioStorage.email);
        return;
      }
      
      // Si no está en Storage, intentar de localStorage
      const usuarioLocal = localStorage.getItem('usuarioActual');
      if (usuarioLocal) {
        try {
          this.usuarioActual = JSON.parse(usuarioLocal);
          console.log('Usuario cargado de localStorage:', this.usuarioActual.email);
          
          // También guardar en Storage para futuras sesiones
          await this.storage.set('usuarioActual', this.usuarioActual);
        } catch (parseError) {
          console.error('Error parseando usuario de localStorage:', parseError);
        }
      }
      
    } catch (error) {
      console.error('Error cargando usuario actual:', error);
    }
  }

  async login(email: string, password: string): Promise<boolean> {
    try {
      console.log('Intentando login para:', email);
      
      // PRIMERO: Buscar en Ionic Storage (sistema nuevo)
      const usuarios = await this.storage.get('usuarios') || [];
      console.log('Usuarios en storage:', usuarios.length);
      
      const usuarioStorage = usuarios.find((u: any) => 
        u.email === email && u.password === password
      );
      
      if (usuarioStorage) {
        console.log('Usuario encontrado en Storage');
        this.usuarioActual = usuarioStorage;
        await this.storage.set('usuarioActual', usuarioStorage);
        localStorage.setItem('usuarioActual', JSON.stringify(usuarioStorage));
        localStorage.setItem('registeredUser', usuarioStorage.email);
        localStorage.setItem('registeredPass', usuarioStorage.password);
        return true;
      }
      
      // SEGUNDO: Buscar en localStorage (sistema antiguo)
      const savedUser = localStorage.getItem('registeredUser');
      const savedPass = localStorage.getItem('registeredPass');
      
      if (email === savedUser && password === savedPass) {
        console.log('Usuario encontrado en localStorage (sistema antiguo)');
        
        // Crear usuario compatible con el nuevo sistema
        const usuarioCompat = {
          id: Date.now(),
          nombre: 'Usuario Existente',
          email: email,
          matricula: 'LEGACY001',
          password: password,
          fechaRegistro: new Date().toISOString(),
          activo: true,
          rol: 'estudiante'
        };
        
        this.usuarioActual = usuarioCompat;
        await this.storage.set('usuarioActual', usuarioCompat);
        localStorage.setItem('usuarioActual', JSON.stringify(usuarioCompat));
        
        return true;
      }
      
      // TERCERO: Buscar en localStorage usuarios (backup)
      const usuariosLocalStr = localStorage.getItem('usuarios');
      if (usuariosLocalStr) {
        try {
          const usuariosLocal = JSON.parse(usuariosLocalStr);
          const usuarioLocal = usuariosLocal.find((u: any) => 
            u.email === email && u.password === password
          );
          
          if (usuarioLocal) {
            console.log('Usuario encontrado en localStorage usuarios');
            this.usuarioActual = usuarioLocal;
            await this.storage.set('usuarioActual', usuarioLocal);
            localStorage.setItem('usuarioActual', JSON.stringify(usuarioLocal));
            localStorage.setItem('registeredUser', usuarioLocal.email);
            localStorage.setItem('registeredPass', usuarioLocal.password);
            return true;
          }
        } catch (parseError) {
          console.error('Error parseando usuarios de localStorage:', parseError);
        }
      }
      
      console.log('Usuario no encontrado');
      return false;
      
    } catch (error) {
      console.error('Error en login:', error);
      return false;
    }
  }

  async logout() {
    try {
      const alert = await this.alertController.create({
        header: 'Cerrar sesión',
        message: '¿Estás seguro de que deseas salir?',
        buttons: [
          {
            text: 'Cancelar',
            role: 'cancel'
          },
          {
            text: 'Salir',
            handler: async () => {
              this.usuarioActual = null;
              
              // Limpiar Storage
              await this.storage.remove('usuarioActual');
              
              // Limpiar localStorage
              localStorage.removeItem('usuarioActual');
              localStorage.removeItem('registeredUser');
              localStorage.removeItem('registeredPass');
              
              this.router.navigate(['/login']);
            }
          }
        ]
      });
      
      await alert.present();
      
    } catch (error) {
      console.error('Error en logout:', error);
    }
  }

  isAuthenticated(): boolean {
    return this.usuarioActual !== null;
  }

  getUsuarioActual() {
    return this.usuarioActual;
  }

  getNombreUsuario(): string {
    return this.usuarioActual?.nombre || 'Usuario';
  }

  getEmailUsuario(): string {
    return this.usuarioActual?.email || '';
  }

  async cambiarPassword(nuevaPassword: string): Promise<boolean> {
    try {
      if (!this.usuarioActual) return false;
      
      const usuarios = await this.storage.get('usuarios') || [];
      const usuarioIndex = usuarios.findIndex((u: any) => u.id === this.usuarioActual.id);
      
      if (usuarioIndex !== -1) {
        // Actualizar en Storage
        usuarios[usuarioIndex].password = nuevaPassword;
        this.usuarioActual.password = nuevaPassword;
        
        await this.storage.set('usuarios', usuarios);
        await this.storage.set('usuarioActual', this.usuarioActual);
        
        // Actualizar en localStorage
        localStorage.setItem('usuarioActual', JSON.stringify(this.usuarioActual));
        localStorage.setItem('registeredPass', nuevaPassword);
        
        return true;
      }
      
      return false;
      
    } catch (error) {
      console.error('Error al cambiar contraseña:', error);
      return false;
    }
  }
}