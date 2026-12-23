// CYBERWORLD - titik sambung (event) untuk sistem tambahan: sistem, musik, misi, hacking, cuaca.
// File tambahan mendaftar lewat EXT.on(event, fn). Handler yang mengembalikan true menghentikan perilaku bawaan
// (hanya untuk event yang memeriksanya: key, npc).
const EXT = {
  h: {}, data: {},
  on(ev, fn) { (this.h[ev] = this.h[ev] || []).push(fn); },
  emit(ev, ...a) {
    for (const f of this.h[ev] || []) { try { if (f(...a) === true) return true; } catch (e) { console.error('EXT ' + ev, e); } }
    return false;
  },
  // data tersimpan per sistem: pack() dipanggil saat save, unpack(data) saat load (data undefined untuk save lama)
  store(id, pack, unpack) { this.data[id] = { pack, unpack }; },
  pack() { const o = {}; for (const k in this.data) { try { o[k] = this.data[k].pack(); } catch (e) { console.error('EXT pack ' + k, e); } } return o; },
  unpack(o) { for (const k in this.data) { try { this.data[k].unpack((o || {})[k]); } catch (e) { console.error('EXT unpack ' + k, e); } } },
};
