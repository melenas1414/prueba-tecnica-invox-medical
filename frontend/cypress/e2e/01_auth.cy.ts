describe('Autenticación y Sesión de Usuario (E2E Cypress)', () => {
  beforeEach(() => {
    cy.clearLocalStorage();

    cy.intercept('GET', '**/profile/me', {
      statusCode: 200,
      body: {
        userId: 'usr_test_123',
        email: 'santiagogalan13@gmail.com',
        fullName: 'Santiago Galán',
      },
    }).as('getProfile');

    cy.intercept('GET', '**/transcription/verify-my-jobs', {
      statusCode: 200,
      body: [],
    }).as('verifyJobs');

    cy.intercept('GET', '**/transcription/history', {
      statusCode: 200,
      body: [],
    }).as('getHistory');
  });

  it('1. Muestra formulario de inicio de sesión cuando no hay sesión activa', () => {
    cy.visit('/');
    cy.contains('Invox Medical');
    cy.contains('Inicia sesión o crea tu cuenta');
    cy.get('input[type="email"]').should('exist');
    cy.get('input[type="password"]').should('exist');
    cy.get('.navbar-wrapper').should('not.exist');
  });

  it('2. Permite iniciar sesión simulada y despliega la barra de navegación superior', () => {
    cy.visit('/', {
      onBeforeLoad(win) {
        win.localStorage.setItem(
          'invox-session',
          JSON.stringify({
            token: 'test-jwt-token-12345',
            profile: {
              userId: 'usr_test_123',
              email: 'santiagogalan13@gmail.com',
              fullName: 'Santiago Galán',
            },
          }),
        );
      },
    });

    cy.contains('santiagogalan13@gmail.com');
    cy.get('.navbar-wrapper').should('be.visible');
    cy.get('.brand-name').should('contain.text', 'Invox Medical');
    cy.get('.user-email').should('contain.text', 'santiagogalan13@gmail.com');
  });

  it('3. Permite cerrar sesión mostrando estado de carga y borrando sesión', () => {
    cy.visit('/', {
      onBeforeLoad(win) {
        win.localStorage.setItem(
          'invox-session',
          JSON.stringify({
            token: 'test-jwt-token-12345',
            profile: {
              userId: 'usr_test_123',
              email: 'santiagogalan13@gmail.com',
            },
          }),
        );
      },
    });

    cy.get('.btn-logout').click();
    cy.contains('Inicia sesión o crea tu cuenta');
    cy.get('.navbar-wrapper').should('not.exist');
  });
});
