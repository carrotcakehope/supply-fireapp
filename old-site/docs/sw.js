// 옛 주소 정리용: 예전에 깔린 서비스워커를 이 파일로 교체한 뒤, 저장해 둔 옛 앱 파일을 지우고 스스로 해제한다.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('fireapp-v')).map(k => caches.delete(k))))
      .then(() => self.registration.unregister())
  );
});
