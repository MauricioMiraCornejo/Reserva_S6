import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { RegistroPage } from './registro.page';
import { ReactiveFormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { RouterTestingModule } from '@angular/router/testing';
import { Storage } from '@ionic/storage-angular';
import { AlertController } from '@ionic/angular';

describe('RegistroPage', () => {
  let component: RegistroPage;
  let fixture: ComponentFixture<RegistroPage>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [RegistroPage],
      imports: [
        IonicModule.forRoot(),
        ReactiveFormsModule,
        RouterTestingModule
      ],
      providers: [
        {
          provide: Storage,
          useValue: {
            create: jasmine.createSpy('create').and.returnValue(Promise.resolve()),
            get: jasmine.createSpy('get').and.returnValue(Promise.resolve([])),
            set: jasmine.createSpy('set').and.returnValue(Promise.resolve())
          }
        },
        {
          provide: AlertController,
          useValue: {
            create: jasmine.createSpy('create').and.returnValue(Promise.resolve({
              present: jasmine.createSpy('present').and.returnValue(Promise.resolve())
            }))
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(RegistroPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have invalid form initially', () => {
    expect(component.registroForm.valid).toBeFalsy();
  });

  it('should validate required fields', () => {
    const nombreControl = component.registroForm.get('nombre');
    const emailControl = component.registroForm.get('email');
    const matriculaControl = component.registroForm.get('matricula');
    const passwordControl = component.registroForm.get('password');
    const terminosControl = component.registroForm.get('terminos');

    // Todos los campos deberían ser requeridos
    expect(nombreControl?.errors?.['required']).toBeTruthy();
    expect(emailControl?.errors?.['required']).toBeTruthy();
    expect(matriculaControl?.errors?.['required']).toBeTruthy();
    expect(passwordControl?.errors?.['required']).toBeTruthy();
    expect(terminosControl?.errors?.['requiredTrue']).toBeTruthy();
  });

  it('should validate email format', () => {
    const emailControl = component.registroForm.get('email');
    
    emailControl?.setValue('invalid-email');
    expect(emailControl?.errors?.['email']).toBeTruthy();
    
    emailControl?.setValue('test@example.com');
    expect(emailControl?.valid).toBeTruthy();
  });

  it('should validate password length', () => {
    const passwordControl = component.registroForm.get('password');
    
    passwordControl?.setValue('123');
    expect(passwordControl?.errors?.['minlength']).toBeTruthy();
    
    passwordControl?.setValue('123456');
    expect(passwordControl?.valid).toBeTruthy();
  });

  it('should validate password match', () => {
    component.registroForm.get('password')?.setValue('password123');
    component.registroForm.get('confirmPassword')?.setValue('different');
    
    expect(component.registroForm.errors?.['passwordMismatch']).toBeTruthy();
    
    component.registroForm.get('confirmPassword')?.setValue('password123');
    expect(component.registroForm.errors).toBeNull();
  });

  it('should enable submit button when form is valid', () => {
    // Configurar un formulario válido
    component.registroForm.get('nombre')?.setValue('Juan Pérez');
    component.registroForm.get('email')?.setValue('juan@universidad.cl');
    component.registroForm.get('matricula')?.setValue('A2023001');
    component.registroForm.get('password')?.setValue('password123');
    component.registroForm.get('confirmPassword')?.setValue('password123');
    component.registroForm.get('terminos')?.setValue(true);

    fixture.detectChanges();
    
    expect(component.registroForm.valid).toBeTruthy();
  });

  it('should require terms acceptance', () => {
    // Configurar todos los campos excepto términos
    component.registroForm.get('nombre')?.setValue('Juan Pérez');
    component.registroForm.get('email')?.setValue('juan@universidad.cl');
    component.registroForm.get('matricula')?.setValue('A2023001');
    component.registroForm.get('password')?.setValue('password123');
    component.registroForm.get('confirmPassword')?.setValue('password123');
    component.registroForm.get('terminos')?.setValue(false);

    expect(component.registroForm.valid).toBeFalsy();
    expect(component.registroForm.get('terminos')?.errors?.['requiredTrue']).toBeTruthy();
    
    component.registroForm.get('terminos')?.setValue(true);
    expect(component.registroForm.valid).toBeTruthy();
  });
});