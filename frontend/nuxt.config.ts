// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  devtools: { enabled: true },
  css: [
    'materialize-css/dist/css/materialize.min.css',
    '~/assets/css/main.css'
  ],
  app: {
    head: {
      title: 'Nuxt Materialize App',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' }
      ],
      link: [
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/icon?family=Material+Icons' }
      ]
    }
  },
  typescript: {
    strict: true
  },
  runtimeConfig: {
    public: {
      apiBaseUrl: process.env.VITE_API_BASE_URL || 'http://localhost:3333/dev',
      awsEndpointUrl: process.env.VITE_AWS_ENDPOINT_URL || 'http://localhost:4566',
      awsRegion: process.env.VITE_AWS_REGION || 'us-east-1',
      cognitoUserPoolId: process.env.VITE_COGNITO_USER_POOL_ID || '',
      cognitoClientId: process.env.VITE_COGNITO_CLIENT_ID || '',
      cognitoIdentityPoolId: process.env.VITE_COGNITO_IDENTITY_POOL_ID || ''
    }
  }
})

