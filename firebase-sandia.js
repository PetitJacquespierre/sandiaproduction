import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, getDocs, doc, getDoc, setDoc, updateDoc, increment, query, orderBy } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
    projectId: "grow-studio-menus",
    appId: "1:152582182898:web:cf17e88b6b1f861cdc7d6b",
    storageBucket: "grow-studio-menus.firebasestorage.app",
    apiKey: "AIzaSyAv7GDSLS3Kwb-aMAhyQE3YgnPkCNg8cvg",
    authDomain: "grow-studio-menus.firebaseapp.com",
    messagingSenderId: "152582182898",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// 0. Registrar Visita al Sitio Web
export async function registrarVisitaSandia() {
    try {
        if (!sessionStorage.getItem('sandia_visited_session')) {
            sessionStorage.setItem('sandia_visited_session', 'true');
            const now = new Date();
            const yyyy = now.getFullYear();
            const mm = String(now.getMonth() + 1).padStart(2, '0');
            const mesKey = `vis_${yyyy}_${mm}`;

            await updateDoc(doc(db, "sandia_config", "general"), {
                visitas: increment(1),
                [mesKey]: increment(1)
            });
        }
    } catch(e) {
        console.warn("No se pudo registrar la visita:", e);
    }
}

// 1. Verificación de Estado Web (Online / Mantenimiento / Kill Switch)
export async function verificarEstadoSitioWeb() {
    try {
        const docSnap = await getDoc(doc(db, "sandia_config", "general"));
        if (docSnap.exists()) {
            const config = docSnap.data();
            if (config.estadoWeb === "SUSPENDIDO") {
                document.body.innerHTML = `
                    <div style="background:#050a15; color:#fff; height:100vh; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:20px; font-family:'Segoe UI',sans-serif;">
                        <img src="img/Isotipo.png" style="width:90px; margin-bottom:20px; filter: grayscale(1);">
                        <h1 style="color:#e62035; margin-bottom:10px;">Sitio Web Temporalmente Fuera de Servicio</h1>
                        <p style="color:#888; max-width:480px; line-height:1.5;">El servicio se encuentra pausado temporalmente. Para más información o consultas sobre eventos deportivos, comunícate con la organización.</p>
                        <a href="https://wa.me/584126574354" style="margin-top:20px; background:#e62035; color:#fff; padding:12px 25px; border-radius:8px; text-decoration:none; font-weight:bold;">Contactar a Soporte</a>
                    </div>
                `;
                return false;
            } else if (config.estadoWeb === "MANTENIMIENTO") {
                document.body.innerHTML = `
                    <div style="background:#050a15; color:#fff; height:100vh; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:20px; font-family:'Segoe UI',sans-serif;">
                        <img src="img/Isotipo.png" style="width:90px; margin-bottom:20px;">
                        <h1 style="color:#f39c12; margin-bottom:10px;">Estamos en Mantenimiento ⚙️</h1>
                        <p style="color:#ccc; max-width:480px; line-height:1.5;">Estamos actualizando la cartelera de eventos deportivos. Volveremos en unos momentos.</p>
                    </div>
                `;
                return false;
            }
        }
        return true;
    } catch (e) {
        console.warn("Error consultando estado web, permitiendo acceso:", e);
        return true;
    }
}

// 1.5 Obtener Estado de Apertura de 5K Paraguaná Horror Story (Control Automático Abierto / Cerrado)
export async function verificarEstadoInscripcionesHorror(defaultAbiertas = false) {
    return false; // Evento culminado permanentemente
}

// 2. Obtener Eventos Deportivos desde Firebase (Ordenados en memoria)
export async function getSandiaEventos() {
    try {
        const querySnapshot = await getDocs(collection(db, "sandia_eventos"));
        const eventos = [];
        querySnapshot.forEach((d) => {
            eventos.push({ id: d.id, ...d.data() });
        });
        eventos.sort((a, b) => (a.orden !== undefined ? a.orden : 999) - (b.orden !== undefined ? b.orden : 999));
        return eventos;
    } catch (error) {
        console.error("Error al obtener eventos de Firestore:", error);
        return [];
    }
}

// 3. Obtener Aliados Comerciales desde Firebase (Ordenados en memoria)
export async function getSandiaAliados() {
    try {
        const querySnapshot = await getDocs(collection(db, "sandia_aliados"));
        const aliados = [];
        querySnapshot.forEach((d) => {
            aliados.push({ id: d.id, ...d.data() });
        });
        aliados.sort((a, b) => (a.orden !== undefined ? a.orden : 999) - (b.orden !== undefined ? b.orden : 999));
        return aliados;
    } catch (error) {
        console.error("Error al obtener aliados de Firestore:", error);
        return [];
    }
}

// 4. Gestión de Cupones de Cortesía y Descuentos (Sorteos y Promociones)
// 4. Gestión de Cupones de Cortesía y Descuentos (Multi-evento Sandía Production)
function inferirEventoSlug(data = {}) {
    if (data.eventoSlug) return String(data.eventoSlug).toLowerCase();
    const ev = String(data.evento || '').toLowerCase();
    if (ev.includes('xmas') || ev.includes('xmax') || ev.includes('easy')) return 'xmaseasyrun';
    if (ev.includes('coffee')) return 'coffeerun';
    if (ev.includes('carol')) return 'cumplecarol';
    return 'paraguanahorror';
}

function obtenerMaxUsosCupon(tipo, maxUsosField) {
    if (tipo === 'UN_SOLO_USO') return 1;
    if (tipo === 'DOS_USOS') return 2;
    if (tipo === 'TRES_USOS') return 3;
    if (tipo === 'CUATRO_USOS') return 4;
    if (tipo === 'CINCO_USOS') return 5;
    if (tipo === 'SEIS_USOS') return 6;
    if (tipo === 'SIETE_USOS') return 7;
    if (tipo === 'OCHO_USOS') return 8;
    if (tipo === 'NUEVE_USOS') return 9;
    if (tipo === 'DIEZ_USOS') return 10;
    if (typeof maxUsosField === 'number' && maxUsosField > 0) return maxUsosField;
    return null; // REUTILIZABLE (ilimitado)
}

export async function consultarEstadoCupon(codigo, eventoSlug = null) {
    try {
        const idSanitizado = String(codigo).trim().toUpperCase();
        const docRef = doc(db, "sandia_cupones_horror", idSanitizado);
        const snap = await getDoc(docRef);
        
        if (!snap.exists()) {
            return { valido: false, razon: 'NO_EXISTE', mensaje: 'Este código de cortesía no está activo o no ha sido habilitado.' };
        }

        const data = snap.data();
        if (eventoSlug && inferirEventoSlug(data) !== eventoSlug) {
            return { valido: false, razon: 'EVENTO_INCORRECTO', mensaje: 'Este cupón no corresponde a este evento.' };
        }
        const maxUsos = obtenerMaxUsosCupon(data.tipo, data.maxUsos);
        const esReutilizable = maxUsos === null;
        const usosActuales = Number(data.usosCount !== undefined ? data.usosCount : (data.estado === 'USADO' ? 1 : 0));
        const precioUSD = (data.precioUSD !== undefined) ? Number(data.precioUSD) : 0;

        // Si tiene límite de usos (1, 2 o 3) y ya alcanzó su límite o fue quemado
        if (!esReutilizable && (data.estado === 'USADO' || usosActuales >= maxUsos || (data.usadoEn && !data.habilitado && maxUsos === 1))) {
            return { valido: false, razon: 'YA_USADO', mensaje: `Este cupón (${idSanitizado}) ya alcanzó su límite de canjes permitidos.` };
        }

        // Si está pausado manualmente por el administrador
        if (data.estado === 'PAUSADO' || data.habilitado === false) {
            return { valido: false, razon: 'PAUSADO', mensaje: 'Este cupón se encuentra pausado temporalmente.' };
        }

        return { 
            valido: true, 
            data,
            precioUSD: precioUSD,
            esReutilizable: esReutilizable,
            maxUsos: maxUsos,
            usosActuales: usosActuales
        };
    } catch (error) {
        console.error("Error al consultar cupón en Firestore:", error);
        return { valido: false, razon: 'ERROR', mensaje: 'Error al consultar disponibilidad del cupón.' };
    }
}

export async function marcarCuponUsado(codigo, atletaData = {}, cuponInfo = {}, eventoMeta = null) {
    try {
        const idSanitizado = String(codigo).trim().toUpperCase();
        const docRef = doc(db, "sandia_cupones_horror", idSanitizado);

        const snap = await getDoc(docRef);
        const currentData = snap.exists() ? snap.data() : (cuponInfo.data || {});
        const maxUsos = obtenerMaxUsosCupon(currentData.tipo, currentData.maxUsos);
        const usosPrevios = Number(currentData.usosCount !== undefined ? currentData.usosCount : (currentData.estado === 'USADO' ? 1 : 0));
        const nuevosUsos = usosPrevios + 1;
        const eventoNombreFinal = (eventoMeta && eventoMeta.evento) || currentData.evento || '5K Paraguaná Horror Story';
        const eventoSlugFinal = (eventoMeta && eventoMeta.eventoSlug) || currentData.eventoSlug || inferirEventoSlug(currentData);

        const infoAtleta = {
            nombre: atletaData.nombre || '',
            cedula: atletaData.cedula || '',
            email: atletaData.email || '',
            telefono: atletaData.telefono || ''
        };

        if (maxUsos === null || nuevosUsos < maxUsos) {
            // Aún le quedan usos disponibles (o es multiuso ilimitado): incrementa contador y sigue activo
            await setDoc(docRef, {
                codigo: idSanitizado,
                estado: 'HABILITADO',
                habilitado: true,
                usosCount: nuevosUsos,
                ultimoUsoEn: new Date().toISOString(),
                ultimoAtleta: infoAtleta,
                atleta: infoAtleta
            }, { merge: true });
        } else {
            // Alcanzó el límite exacto (1/1, 2/2 o 3/3): se quema y desactiva automáticamente
            await setDoc(docRef, {
                codigo: idSanitizado,
                estado: 'USADO',
                habilitado: false,
                usosCount: nuevosUsos,
                usadoEn: new Date().toISOString(),
                ultimoUsoEn: new Date().toISOString(),
                ultimoAtleta: infoAtleta,
                atleta: infoAtleta,
                evento: eventoNombreFinal,
                eventoSlug: eventoSlugFinal
            }, { merge: true });
        }
        return true;
    } catch (error) {
        console.error("Error al registrar cupón en Firestore:", error);
        return false;
    }
}
