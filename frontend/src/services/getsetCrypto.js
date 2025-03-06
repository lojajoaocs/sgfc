
import CryptoJS from 'crypto-js';

const keySalt = import.meta.env.VITE_KEY;
const salt = import.meta.env.VITE_SALT_KEY;

export const getSalt = (key) => {
    return key + salt;
}

export const add = (data, name) => {
    const storage = localStorage;
    const key = keySalt;
    const salt = getSalt(key);
    var newdata = CryptoJS.AES.encrypt(data, salt).toString();
    storage.setItem(name, newdata);
}

export const get = (name) => {
    const storage = localStorage;
    const key = keySalt;
    const result = storage.getItem(name);
    if (result) {
        try {
            const salt = getSalt(key);
            const bytes = CryptoJS.AES.decrypt(result, salt);
            const originalText = bytes.toString(CryptoJS.enc.Utf8);
            return originalText;
        } catch (e) {
            return result + 'Erro: ' + e;
        }
    }
    return result;
}

