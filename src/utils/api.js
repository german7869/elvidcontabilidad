import axios from 'axios';

const api = axios.create({
   baseURL: 'https://contabilidadapi.orohotelboutique.com',

});

export default api;