// 홈 화면 픽셀 일구. 겨울(12~2월): 눈사람 만들기 ↔ 소화전 눈 치우기 (누르면 바뀜), 그 밖의 달: 옥내소화전.
// 모든 장면은 한 번 재생한 뒤 마지막 모습으로 멈춘다.
// 고치면 index.html의 ?v= 숫자도 올릴 것 (서비스워커 캐시).
(function initHomeIlgu() {
  // 그림 원본: mockups/일구-그림/*.png (64x64 도트)
  const SPRITES = {
    "base": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAACXBIWXMAAAPoAAAD6AG1e1JrAAACpElEQVR42u1avU7EMAy+l0BigImFASEx8AZMDAgWJBYWXoCV6cTKwtMw3ZuwsDHeciuoKCfl5Lh27IS0dXqxZN1PU9vflzR2ki4WTZo0adJkfDk4PO+g7h3o04ubQGdNBgea01kRkQKcImJ24Nerq6jOigSu97XgqyZAM/RjwKsnQSIAApdImA0BOPdzWi0BtydHnVcIJDcNwt/QtlngP9+rncZ6NJUIp9C2KSIwcEiAFpymLeVjchI48E43H689YBCwuw6VI8O35fxMQgI15GMkcKA5xfdIfkZ9JGLAqWsQmAQEt6fukfxPBl4KrpRqYpgt+MlI0ICzREBxEjSMx57x5fXlVrUApfbO16ijQEp3Y/a+lvTiBFDO/Ew9JQFcXIPMA1ze1gzHFJI07aV4BssElDMpxw9BAPQ9CnhqxccG+n4fKNUuZmP3H7LDETXpSrFHAA6aCV7saYUdEyvCVAJge0xAYGuuBHDAc+2YICCYBBMegagKdkaZ8IqNgtx8b733pUJpCB0t3f2nRtg78FyhVBq4afC4UJJ2dlJ3hsxuiWsqRu1eIAe6SuBfD8dbdd/d7i5VtsbU3wPtVDH8H5/fus3LWaDcvj8ES50FYDt3T0vbE6AD/7v+7AVOkeB++94lzwIIG06dD5spEAVK/Rfs9ydc4+ybqgJxkFTQuUrZNnk05gOFAVPH3zGw+K0RTALl09TZ4C71ZRIAScC9zvmbnABf6ATbZIWGfzACQFHlP008Brh4cTN5aQJ82jRZFlNFTEkScN1guigamoAqSuG9JqC3ECow+VW5IKJWdDlazT6A5jA1ZSls7oWo0u8T5ByGVvcISPt61FCPnQMuahLNOwXaXeXqwDcCiHUCXjNwBFDtqySAO0rncnpK2yZNmjQpJX84a4UJcUEvzAAAAABJRU5ErkJggg==",
    "jump": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAACXBIWXMAAAPoAAAD6AG1e1JrAAACwklEQVR42u2aPUpEMRDH9xKChVY2FiJYeAMrEdFGsLDyFFaLB1BvIdhrtdew0ELsLG3sRFjJQmTe7My8mbd5+TKBKZZNMvn/kpfJ12TSUksttdRS/LS2vjuH9u9Eb+8dd6xqGJxozqoCYRFOgahO/OfsQLSqIHC9rxVfNADN0JeEFw+hDwAU3gehGgA49nNWLICTrY25NyhkaBiEv2Hd2Qr/+Zj9mdSjVhDOYN3ZgKCEQwBacZq8lI9kICTh3r6erpeEQcHuf2gcDJ9X8hUFBPwGpcZQEDjRnOEyWn+jzRMW0TgvFKaFxpWxtiO5+DEsOgStwxjirb6iAXBDVco3PdxfmFZgX37nS/NJBQPAOfPfqbZBoQz6lNoWdB6QZu2Ywx+PAqlNwSMB5cQaGkMC8Da6eGotAJ1IAIZA0pTB/pPtFaTvHwvQQNCWGbWnV44Sd2dd6+llFkxPPXkCwI1WQFCJJ+opEgDMjwF06qoVADX8yZFQEoDOJKhs+MvRRcesAJJPgqbeI77975vbjlkn0+Shb8janINgPWOgVp/RIEDHUHTf2twcBZTicRuiAaCE4mVpyM2PtO/wvqICIMVf7bDr81VEw32H9zHqKdAQCL5xz69v89PLqbhZ0Rqsw9V5//DIAki6B/Disb2fby7+c6e7XOznzJdxdVB1w08xWTj0EDgA3rhzfyiWuguQ6oS+ky+EXC9xPcVBcL99OfIuQKjLl8vmmgxCkEB0zvsN/2HhWYnHK0PYQKkXLYbrzfKCFIOgeravh53hVyMQQtbClybHgQAgBDwKinkcEXL4FwcAhrVQ4mHYbAAagAagrMdSISa/okIgvkazboKwjX7dFfPMwLIVzvISZKyXJdGeu+QyCqThXg0ADQTtBeuk5MQdYmoAFC+eg6ABUI14LJAKa/hOobiwt8rrkkkOrzxaaun/pl9mw9bsocru4wAAAABJRU5ErkJggg==",
    "hose": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAACXBIWXMAAAPoAAAD6AG1e1JrAAADOUlEQVR42u2Zv2pUQRTG8xKChYIgAYsgpLC2MY2FpBJSW2ifKpWIDxDE3idIZbAIsbSWPEDAzk4t0gobzpJzOfvtOWdm7t2dP7sz8LGb3bmb+/3mzMyZc3d2euutt956y9vu3X8607Q1pp/sv1K1kTDQ9KPd5yYADUbz5qWpGPN/L18sgdgI8x4AMi319dPB8L5JCCnmLQgyErYCAILQ1oRmzY+Z/82uBWMAWHlBk7lCLICYvKC5XOHw8YMZy9oCx5iuPldg0/9/Xw66+fZBDeGxJr3fKgoBjaMIBCsWhOynXU/RxCoKIGQ+FgZK9kPx9Cq+FqSa92CgvOv4/9JrtWEvb3TVKg4g1ti6ABSFkGIqB4DsEFY9+u9fPpsrtS/9vlwrskGoIfyLAwit0rxV5QDA95IdgAWBzYcgSSMpUSUXP8wNsq4DoURl3QAkhCLboQUhaP709YI8APJgtQRAXF/FyY+VYn5QYMSXAAHAKk6CUWlsIgBzN9lkAGgY53wTAEwIkRHgzn34rSoATIqCiblAVaWwlCPtVBXb/mqAUKX5UH6wFeYxPxhT7QkZr968lyh56bOXVjdnXAL4dfRwQVTA1DJIS9SfrosFUA0sNn9zsrckqyTON4/lcb4uZIy+v7r4MlfxM4I0/+bt8YIJDQKPNEcJmrcgyGj5/PHd7N/P8+F90aIpAyDzf65/mBCG5wB33/F18nPur00RMkz6fnY6N02v2QBY8y0UAcOiqEwPnu9khM2w+DMWG8a/swCwytJsXlsDtIOON6qaaexLRqWyAPBK0giAIXhVH/qOpgkJRx/Ncx4ha4EWkCwAEAIb51WdYcQ87tIASDPSuDcAa98KtdHkf4jbWFSl6O563r5wFK2yWfF6oHWO1wBY1WTM+Dhi5N8yiopVgkMQ5E1J4xTWMjmxjGDGiEKYxbM9ryosFzUEgCOMu4WWPUoAVZ/6LPMYzlKaWS37q/pAJG9QG3U81aWq+hqAF/JjjsDaYlklgFDIr7IaVN0TIG/UY54iW9PC2l6LjrQ0isItLvYxupbBWf2LA2CTmrwT4aoAVDsFvJvSEiU8xEzp32RRNARuDOjeeuutt6ntFvNVmbfVRfrOAAAAAElFTkSuQmCC",
    "blink": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAACXBIWXMAAAPoAAAD6AG1e1JrAAACqElEQVR42u1avU4DMQzuSyAxwMTCgJAYeAMmBgQLEgsLL8DKVLGy8DRMvAkLG2OXrqCiVErl+OzEiXKJk8aS1Z/L2f6++BInucViyJAhQ4aUl4PD8w3UvQN9enHjaNdkcKA57YqIGOAUEd2BX31eebUrErjel4JvmgBJ6vuAN09CiAAIPERCNwTguZ/TZgm4PTnaWIVAUqdB+BvaVgv89+dzp74ejSXCKLStiggMHBIgBSdpS/moTgIH3uj643UCDAI216FyZNi2nJ8qJFAp7yOBA80pvifkp+gj4QNOXYPAQkBwe+qekP9q4EPB5VJJDN2Cr0aCBJyvzfL6cqtSgKH20niK9r70Gc+hxlfRLAhNdyXTX0p6dgIoZ3akrkkAF9cs4wA3b9cmgIpntpmAcsalIiYmZTDl7oG+i4CnVnxsRfh+v1Ounc+G8z+wxVWAVVeKEwJgwJ7gIQAyGwR2VKwIYwmA7TEBjq1eCeCAp9pRQYAzCEY8Al4N2Cky4GXLgtTpTnvvhwqlucpgVb1P1Qh7B54rlHIDVw0eF0qhnZ3YnSG1W+KSilG6F8iBbhL498PxVs13s7tLla0+tfdAO02k/+Pz22b9cuYot+8PwVJnAdjO3dNS9wBowP+tviaBUySY37Z3ybMAwoZR40PnFIgCpf5z9vsjrnH2VVWBOEgq6FSlbKs8GrOBwoCp428fWPzWCCaB8qnqbHA39SUSAEnAvc75q06ALXScbbJM6e9kACiq7KeKxwAXL2Ykz02AnTZVlsVUEZOTBFw3qC6K5iagiVJ4rwmYLIQyDH5NLoioFV2KNrMPIDlMjVkKq3shKvf7BClngc09AqF9PSrVfeeAi5ZE8k6BdFe5OfCDAGKdgNcMHAFU+yYJ4I7SuTk9pu2QIUOG5JJ/EL6KnYsjCw8AAAAASUVORK5CYII=",
    "push1": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAACXBIWXMAAAPoAAAD6AG1e1JrAAACoUlEQVR42u2asU4DMQyG+xJIDCAhISQGhMTAzMLEgJiQWHgGVibEysLTMPVh2BhZOiGdVJTBlevaiZP2EvuaSBZXLpfe/53PsZPOZr311ltvvdVvB4eXS8n2QvT51b1ok4MBYk7ObqLCJRjuxQfhYLkAXEPQiv+d30bNLYScpx8T7xIAFa91fyrc7atQAgAL5yBMEkAsH6DTpgsAD6dHS2wcAG0+4C43CIKHn/maSU9zGzMJgROPLZzXitdAMwUhJR5s8fUe9QI4F/pR465rDgHec414DAELwsYJl0A0jwe5wiUQ2LTX4O8Ox2bFbwtJO25VCDmixgLQDIIV8dL4o0PYNYC3u2v1eKEv7h/Gp3GjCgBNsNL244RpQTUFIInjovSYrwC9l2pxIDZP5zz9nDyC9uXuo9psIEFIeciYAKrnA7TqS4r/fFy3CAA85gYANAbu1zwlzhKPIGTNIuT65sI7gB0DoK6/AcEDABaCAoAUDNf+bxVAkReU5gAWxau8YIREyOSyWA0IVLyJqZDeTO5iRyoBwoFRKtDMxQQpYyypKCHbowbncB+zewS5xomjxY/Z2BBu5PvpeGWL14vl88vHysLnYLmVI9cfe5YJAFg8CMUAhuFv+gCwcMlySmepCjTn/vD0xwAQW4toUg7vCoDGUgGzyb4ANydz4nEwpKadEUzuA2oBAARJHJwPf/HPY8ymu1LgCcewcSm5/cZ+IAIEx0E8vCIutsHhSXI7vppYQAHgGGH2hxA4ekOQ2jsAXJQuAeBKvAQBPlMQkwXAFTvSvF0i3gWAVFzQJjESSDcQNCmtNuNzsfRVumscA+Nq7a90yzzm7tIYkwAQE5FaTncNQBvIUhBNQ8A3z80CJQDoeC68YNsy1kUp3FtvvU2u/QOTVjAVOzhKSgAAAABJRU5ErkJggg==",
    "push2": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAACXBIWXMAAAPoAAAD6AG1e1JrAAACpUlEQVR42u2asU4DMQyG+xJIDCAhISQGhMTAzMLEgJiQWHgGVibEysLTMPVh2BhZOiFVKsrgynXtxL7eXexrLFm99nJp/u9yjpPcbNasWbNmzca3g8PLleR7Ifr86l70ycEAMSdnN1nhEozw4pNwcCuA0BC04n/nt1kPC8Fy93PiQwKg4rXdnwoP+yh0AYCFcxAmCSCXD9BhMwSAh9OjFXYOgDYfCJcbJMHLn/mGS3dzF3cJgROPPZ3XitdAcwWhJB588fWe7QVwLpWjzl1XHQI85xrxGAIWhJ0TLoGoHg+swiUQ2LXX4P9Ox27F7wpJW++oECyihgJQDYIX8VL9g0PoG8Db3bW6vlQWl0/107gxCgBNsNKW44RpQVUFIInjovSQjwBty2hxIDdOW+6+JY+gZbl2jDYaSBBKPWRIAKPnA3TWVxT/+bjpGQC4zi0AqA5crnpKbBKPIJhGEXJ9deENQM8AaNffghABAAtBAUAKhhu/ewXQqRd0zQE8ilf1ggESIZfLYmNAoOJdDIW0MdbFjlIChAOjNEFzFxOkjLHLjBKyPepwDpdxu0dgdU4cnfy4jQ2pId9Px2tfvF6snl8+1p6+J7fOHLnyuGe5AIDFg1AMYLn8mz4ALFxyy9RZmgW66/5w94cAkFuLqDId7guAxksBs8q+ADcmc+JxMKSuHRFc7gNqAQAESRycT5/49Ri36a4UeNIxbFxK3X5rPxABguMkHh6RENvgcCe5HV9NLKAAcIxw+yIEjt4QpPYOABeluwAIJV6CAN8piMkC4CY70rjdRXwIAKW4oE1iJJBhIGhSWm3G537Zq+/XZUoLJWGCoWVpS72dhq4LDSAnQLuhGiYpot1b0/AcBFcLHSUA9NPSaA6Ce/Glxc9a9TRr1qyZ1v4BmIQuh8aZIywAAAAASUVORK5CYII=",
    "lift": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAACXBIWXMAAAPoAAAD6AG1e1JrAAACqUlEQVR42u2asUoEMRCG7yUECwVBBAsRLKxtrCzESrDxGWytxNbGp7G6h7GzvOYq4eAkQo652ZnZSfY2mdlLYHBxs7n9vyQzk2Rns1ZaaaWVVsqXg8PLNWd7Ifr86p61ycGIYk7ObkThHAz34oPwaKkAXEPQil/Mb0VzCyGl9yXxLgFg8drhj4W7nQo5AKBwCsIkAUj5AA6bLgA8nB6toVEAtPmAu9wgCF79zLeM680hZhICJR5auK8Vr4FmCkKf+GjLr3dxFMR7oR426rnqEOI814iHEKAgaJRwDkR1f5AqnAMBTfsM/O1wbVb8UEjadotCSBE1FgDcdjEAVsRXGwW7BvB2d/1vmvZw3dA+9hujQ6B+lBOvqTd0BFQDwImjvPTYAOC7FJsGUpxO6f2UPALXpd6jqDOUxNcAUDwfwKu+XvGfj9smAIBtdgCANmC96ilxkngAISmKoOerC98lACqud66nDIAa+p0p4gEACSFjCmhAmgGQNQpycwCL4lWjYIREyOS2WAkIJsXj/CB1s2MS4jUgUmDAKEBlezAJMpEQabJFCQxObanwCAVX3RzRiP9+Ou5Y3NGV4OCkiFr24nvxrwkAUPzy9WJjzy8fG4v/y1k6S8+YAQCFYwCr1W82AGm/wVTvUwCwpe4c4SU39BdVlsNjAaDEUc6zmueHixWNeA6IFA2gYDPCqfCj7X0qIkhRIHwgwd0zdRAKXyhcxzDH9TiZE6BREsTH+i6OwaMQ6sRX4wu4aWI27cXOK87LvQNAOaYcAK7EcxCgx+7zBZMAQC12uPidI97NslfyC1wy02fVDjvGPDTVfP5S/LDTwucyfRslbpyhdncn6TgNPOcagCRAe6DqJimilq9DzhRM7fT0ARiyPUVBMC++b/OzVjuttNJKK9ryB0PmIRXBI9zvAAAAAElFTkSuQmCC",
    "toss": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAC1klEQVR42u2au0oDQRSG8xKChYIggoUIFtY2VhZiJdj4BoKtVbC1sfARrC2t8jB2ljZWQmBlQo78OTlnLpu9nBln4JDL7ob9vrmdnclkUksttdRSyzBla/u4wfh30IcnlytRtAwNWouiJITAv2bnf6/0vhgJDmLv4EyElqKolkDwkgBJgtYVshwsQ/BaF+Cw2Y4PKQJiZwY8x7QEhPcJCNUy/x3+m2YlxAgIgUvBJWQjACWEav37/VGNbAZDTYAvHwjBU1zt7zTTi9Nm/jlbvM9GQKjJI6SD84UDx/fmBLibokB4qV/Hgrtap5qXJJgRgTfmAsGkJh2qbV8r4NePLoHD9x2mJLSF5007tu+jAJSQnYDUGvdJoFnCFHyXYtYEPF8vAiUMLiAEGCNAqll+bO34Eh4lmIMfWoDJPr+pABooX+9uVn8vBwHSNKXVYCjb87aCMUZ/L9wy6VHP4fAeCSktDe8NM9JeBUiAOCJvIiBlduAtc5DnBT4H8/lYTXd7EqCl4b12D0kC/67NGBAaVHFc4PCDZ4d4MxRdPPD44GPHiVGzwy4lSJDYxE3Ba12jq/xfgjQFHxokY6HbZpom4GNmCj5wpoDjNdL0a3aJTAO/vX9qpi9vzffDUbDJ03UfN7uLGPVpcNMZwwE7eBfz+Y8qgAsjeBRgHh4luBt3sCiAPvMMEuFpcRUFkIQs4bXgzRrh6Xh28KkCsLm77wieHy8GXmrW9L0kyDSoOiVGQOMAiQLwzxRmBWC+Hlv7CL6ya8QEkASzLcD3DE6DmItQ/5cEZdEFpDV7SUCqhGwFYF4v7QwXJ0BaK+TzeBcC3LXmBUgrRFxE29o3LUCSIH3mU12sgGySH2mJTPqfgLSc5ousHnpi9hBi1gpG3/3texOl7R5AUfBac88aPlYAT5i0tcMiBUgpczHwIQESVHECMEUmsNCenXR+1gK07bOU8ye11FJLLQOUX+APF0YGQVKuAAAAAElFTkSuQmCC"
  };

  const pet = document.getElementById("home-ilgu"), cv = document.getElementById("home-ilgu-canvas");
  if (!pet || !cv) return;
  const ctx = cv.getContext("2d");
  const W = cv.width, H = cv.height, FIRE_X = 106, HOSE_X = 18;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const C = { water: "#6cc4ff", waterL: "#d3f0ff", white: "#ffffff", fire: "#ff7a1f", fireL: "#ffd23f", smoke: "#8b8b8b" };
  const WINTER = [11, 0, 1].includes(new Date().getMonth());
  const STATES = [
    { id: "snow", winter: true, text: "눈사람 만들기" },
    { id: "dig", winter: true, text: "눈에 묻힌 소화전 꺼내기" },
    { id: "hose", winter: false, text: "옥내소화전으로 불 끄기" }
  ].filter(s => s.winter === WINTER);
  let img = {}, state = Math.floor(Math.random() * STATES.length), now = 0,   // 첫 장면은 열 때마다 무작위
 stateAt = 0, fire = 1, parts = [];

  function rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }

  // 몸은 그대로 두고 머리(위 39줄)만 1칸 내려 숨 쉬는 것처럼 보이게 한다
  const HEAD = 39;
  function drawPet(name, x, lift, breath) {
    const y = H - 60 - lift, s = img[name];
    ctx.drawImage(s, 0, HEAD, 64, 64 - HEAD, x, y + HEAD, 64, 64 - HEAD);
    ctx.drawImage(s, 0, 0, 64, HEAD, x, y + breath, 64, HEAD);
  }

  // 불길 한 가닥: 아래가 통통하고 위로 갈수록 뾰족하며, 위쪽일수록 크게 일렁인다
  function flame(x, half, h, c, phase) {
    for (let i = 0; i < h; i++) {
      const u = i / h, w = Math.round(half * (u < .25 ? .8 + u * .8 : Math.pow((1 - u) / .75, .85)));
      const sway = Math.round(Math.sin(now / 110 + phase - u * 4) * 2.4 * u);
      rect(x - w + sway, H - 1 - i, w * 2 + 1, 1, c);
    }
  }
  function drawFire(size) {
    const k = size * (1 + Math.sin(now / 130) * .05), x = FIRE_X;
    for (const [c, m] of [["#e2401b", 1], [C.fire, .78], [C.fireL, .5], ["#fff3b0", .24]]) {
      flame(x - 6 * size, 5 * k * m, 19 * k * m, c, 1);
      flame(x + 6 * size, 4.5 * k * m, 22 * k * m, c, 3);
      flame(x, 8 * k * m, 34 * k * m, c, 0);
    }
  }

  // ---- 옥내소화전함: 위에 위치표시등·경종·발신기·글자, 아래는 문이 열려 접힌 호스가 보임 ----
  const GLYPH = [
    ["...#...", "..#.#..", ".#...#.", "...#...", "...#...", "#######"],
    ["..#..#.", "####.#.", ".##..##", "#..#.#.", ".##..#.", "..#..#.", "####.#."],
    ["####..#", ".#....#", "#.#.###", "#..#..#", ".#.....", ".#.....", ".######"]
  ];
  const HOSE = { line: "#50231c", light: "#efe3cf", shade: "#cbbba3" };
  // 굵기 4칸 호스를 꺾은선을 따라 그린다 (점은 왼쪽 위 기준)
  function drawHose(pts) {
    const path = [];
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay), 1);
      for (let k = 0; k <= n; k++) path.push([Math.round(ax + (bx - ax) * k / n), Math.round(ay + (by - ay) * k / n)]);
    }
    for (const [x, y] of path) rect(x, y, 4, 4, HOSE.line);
    for (const [x, y] of path) rect(x + 1, y + 1, 2, 2, HOSE.light);
    for (const [x, y] of path) rect(x + 2, y + 2, 1, 1, HOSE.shade);
  }
  function drawBox(alarm) {
    const x = 0, w = 27, h = 51, y = H - h, line = "#50231c", red = "#d8352c", dark = "#a3221d", light = "#ee5b4d";
    rect(x, y, w, h, line); rect(x + 1, y + 1, w - 2, h - 2, red);
    rect(x + 1, y + 1, w - 2, 1, light); rect(x + 1, y + 1, 1, h - 2, light); rect(x + w - 2, y + 2, 1, h - 3, dark);
    // 위치표시등 (불이 났을 때 깜빡임)
    const on = alarm && Math.floor(now / 300) % 2 === 0;
    if (on) { rect(x + 9, y - 5, 9, 5, "#7a2a22"); rect(x + 8, y - 3, 11, 3, "#7a2a22"); }
    rect(x + 10, y - 3, 7, 3, line); rect(x + 11, y - 2, 5, 2, on ? "#ffb3a6" : "#ff5a47");
    // 경종과 발신기
    rect(x + 6, y + 3, 5, 5, "#e9edf2"); rect(x + 7, y + 4, 3, 1, "#8b97a5"); rect(x + 7, y + 6, 3, 1, "#8b97a5");
    rect(x + 16, y + 3, 5, 5, "#e9edf2"); rect(x + 17, y + 4, 3, 3, dark);
    GLYPH.forEach((g, n) => g.forEach((row, j) => [...row].forEach((c, i) => {
      if (c === "#") rect(x + 2 + n * 8 + i, y + 10 + j, 1, 1, C.white);
    })));
    // 열린 함 안쪽: 배관과 밸브, 걸이에 접어 건 호스
    const top = y + 19, bottom = H - 6;
    rect(x + 2, top, w - 4, bottom - top, line); rect(x + 3, top + 1, w - 6, bottom - top - 2, "#2e1512");
    rect(x + 4, top + 1, 2, 9, "#9aa5b1"); rect(x + 4, top + 8, 5, 2, "#9aa5b1");
    rect(x + 3, top + 4, 4, 3, "#ee3b2f"); rect(x + 3, top + 4, 4, 1, "#ff7a6b"); rect(x + 4, top + 5, 2, 1, "#ffd9d3");   // 빨간 앵글밸브
    // 같은 길이, 같은 간격(3칸)으로 접힌 호스. 두 가닥씩 아래가 이어진다
    for (const hx of [8, 14]) {
      rect(hx, top + 3, 5, 17, HOSE.light); rect(hx + 1, top + 3, 1, 16, HOSE.shade); rect(hx + 4, top + 3, 1, 16, HOSE.shade);
      rect(hx + 2, top + 3, 1, 15, "#2e1512"); rect(hx + 1, top + 19, 3, 1, HOSE.shade);
      rect(hx, top + 19, 1, 1, "#2e1512"); rect(hx + 4, top + 19, 1, 1, "#2e1512");
    }
    // 마지막 가닥이 앞턱을 넘어 바닥으로 흘러내림
    drawHose([[19, top + 2], [19, H - 10], [20, H - 7], [22, H - 5], [26, H - 5]]);
    rect(x + 7, top + 2, 16, 1, "#9aa5b1");   // 걸이
  }
  // 불을 끈 뒤 바닥에 내려놓은 호스와 노즐
  function drawHoseDown() {
    const e = HOSE_X + 58;
    drawHose([[26, H - 5], [e - 4, H - 5]]);
    rect(e, H - 5, 7, 4, HOSE.line); rect(e, H - 4, 6, 2, "#b3a88f");
    rect(e + 6, H - 6, 4, 6, HOSE.line); rect(e + 7, H - 5, 2, 4, "#cbbf9f");
  }

  function spray() {
    const r = Math.random;
    for (let i = 0; i < 8; i++)
      parts.push({ x: HOSE_X + 56 + r() * 2, y: H - 60 + 40 + r() * 4, vx: 25 + r() * 8, vy: -15 + r() * 6, g: 40, life: 1.8, c: r() < .3 ? C.waterL : C.water, s: r() < .25 ? 3 : r() < .8 ? 2 : 1 });
  }

  // ---- 눈사람: 굴려서 몸통 → 들어서 던져 머리 → 눈 → 당근 → 단추 → 목도리 → 소방 헬멧 ----
  const SNOW_X = 94, ROLL = 3200, BACK = 3650, TURN = 1080, HOLD = 540, FLY = 430, SWING = 110;
  const ITEMS = ["head", "eyes", "carrot", "buttons", "scarf", "helmet"];
  const SNOW_DONE = BACK + TURN * ITEMS.length;
  const SN = { line: "#51648a", shade: "#bfd4ec", snow: "#f7fbff", dark: "#2b2f3a" };
  const HEAD_Y = H - 34;                       // 완성된 머리 중심
  function disc(cx, cy, rad, c, end = rad) {   // end: 이 줄까지만 (반원용)
    for (let y = -rad; y <= end; y++) {
      const w = Math.floor(Math.sqrt((rad + .4) ** 2 - y * y));
      rect(cx - w, cy + y, w * 2 + 1, 1, c);
    }
  }
  function ball(cx, cy, rad, turn) {
    disc(cx, cy, rad + 1, SN.line); disc(cx, cy, rad, SN.shade); disc(cx - 1, cy - 1, rad - 1, SN.snow);
    if (turn !== undefined) for (let i = 0; i < 3; i++) {   // 굴러가는 게 보이도록 도는 자국
      const a = turn + i * 2.1, d = rad * .55;
      rect(cx - 1 + Math.cos(a) * d, cy - 1 + Math.sin(a) * d, 3, 2, SN.shade);
    }
  }
  function drawItem(kind, x, y, rad = 9) {   // x, y = 물건 중심
    x = Math.round(x); y = Math.round(y);
    if (kind === "head") ball(x, y, rad);
    if (kind === "eyes") { rect(x - 4, y - 1, 2, 2, SN.dark); rect(x + 3, y - 1, 2, 2, SN.dark); }
    if (kind === "buttons") { rect(x, y - 3, 2, 2, SN.dark); rect(x, y + 2, 2, 2, SN.dark); }
    if (kind === "coal") {   // 손에 쥐었거나 날아가는 돌멩이 두 개 (어두운 테마에서도 보이게 테두리)
      for (const d of [-4, 1]) { rect(x + d, y - 1, 4, 4, SN.line); rect(x + d + 1, y, 2, 2, SN.dark); }
    }
    if (kind === "carrot") { rect(x - 2, y - 1, 5, 2, "#ff8a2b"); rect(x - 1, y + 1, 3, 1, "#ff8a2b"); rect(x, y + 2, 1, 1, "#e06f14"); }
    if (kind === "scarf") {
      rect(x - 8, y - 1, 17, 3, "#ee7d2b"); rect(x - 8, y + 1, 17, 1, "#c95f1c");
      rect(x + 4, y + 2, 3, 6, "#ee7d2b"); rect(x + 4, y + 7, 3, 1, "#ffd23f");
    }
    if (kind === "folded") {   // 손에 걸쳐 늘어진 목도리
      rect(x - 4, y - 1, 9, 3, "#ee7d2b"); rect(x - 4, y + 1, 9, 1, "#c95f1c");
      rect(x - 4, y + 2, 3, 6, "#ee7d2b"); rect(x - 4, y + 7, 3, 1, "#ffd23f");
      rect(x + 2, y + 2, 3, 9, "#ee7d2b"); rect(x + 2, y + 10, 3, 1, "#ffd23f");
    }
    if (kind === "helmet") {
      disc(x, y + 1, 9, "#7d1c18", 0); disc(x, y + 1, 8, "#d8352c", 0);
      rect(x - 11, y + 1, 23, 3, "#7d1c18"); rect(x - 10, y + 1, 21, 2, "#ee5247");
      rect(x - 1, y - 5, 3, 4, "#ffd23f");
    }
  }
  const GOAL = { head: HEAD_Y, eyes: HEAD_Y - 1, buttons: H - 13, carrot: HEAD_Y + 2, scarf: HEAD_Y + 9, helmet: HEAD_Y - 7 };
  // 손 위에 놓인 위치 (64x64 그림 기준). lift = 받쳐 든 손, toss = 뻗어 올린 손
  const HELD = {
    head:   { lift: [53, 31], toss: [55, 22] },
    eyes: { lift: [50, 35], toss: [52, 26] },
    buttons: { lift: [50, 35], toss: [52, 26] },
    carrot: { lift: [50, 35], toss: [52, 26] },
    scarf:  { lift: [49, 37], toss: [51, 29] },
    helmet: { lift: [53, 36], toss: [54, 27] }
  };
  // 물건 앞에 다시 그릴 손 부분 [x, y, 너비, 높이]
  const PAW = { lift: [45, 37, 9, 9], toss: [47, 28, 8, 9] };

  function puff(x, y, n) {
    for (let i = 0; i < n; i++) parts.push({ x: x - 5 + Math.random() * 10, y, vx: -14 + Math.random() * 28, vy: -8 - Math.random() * 14, g: 60, life: .5, c: i % 2 ? C.white : C.waterL, s: 1 });
  }
  let landed = 0;

  // 장면을 그리고, 일구의 포즈와 위치를 돌려준다
  function snowScene(t, dt) {
    const ease = p => p * p * (3 - 2 * p), clamp = p => Math.min(1, Math.max(0, p));
    const roll = clamp((t - 250) / (ROLL - 250));
    const rad = Math.round(4 + 6 * clamp(t / 250) + 4 * roll);
    // 손(그림의 52칸, 바닥에서 21칸 위)이 눈덩이 겉면에 닿는 거리
    const reach = q => Math.max(q * .5, Math.sqrt(Math.max(0, q * q - (21 - q) ** 2))) - 4;   // 손끝이 눈에 파묻히게 4칸 겹침
    const endX = SNOW_X - 52 - Math.round(reach(14)), petRoll = Math.round(-8 + (endX + 8) * roll);
    const bx = t < ROLL ? petRoll + 52 + Math.round(reach(rad)) : SNOW_X, by = H - 1 - rad;

    // 바닥 눈: 굴러간 자리는 얇아진다
    rect(0, H - 1, W, 1, SN.shade); rect(bx, H - 2, W, 1, SN.snow);
    const body = () => ball(bx, by, rad, (bx - 40) / 11);

    let pose = { name: "push1", x: petRoll, lift: 0, front: body };   // 굴리는 동안은 눈덩이가 손 앞
    if (t < ROLL) {
      const k = Math.floor(t / 150) % 4;
      pose.name = ["push1", "walk", "push2", "walk"][k];
      pose.lift = k % 2 && !reduced ? 1 : 0;
      if (Math.random() < .35) parts.push({ x: bx + rad - 2, y: H - 3, vx: 6 + Math.random() * 14, vy: -10 - Math.random() * 10, g: 60, life: .45, c: C.white, s: 1 });
      return pose;
    }
    const HOME = 8;
    if (t < BACK) {   // 폴짝 물러나기
      const p = clamp((t - ROLL) / (BACK - ROLL));
      return { name: "lift", x: Math.round(endX + (HOME - endX) * ease(p)), lift: reduced ? 0 : Math.round(Math.sin(p * Math.PI) * 5), front: body };
    }
    body();

    // 이미 얹은 것들
    const turn = Math.floor((t - BACK) / TURN), local = (t - BACK) % TURN;
    const done = Math.min(ITEMS.length, turn + (local >= HOLD + FLY ? 1 : 0));
    const hit = done > landed; landed = done;
    for (const kind of ITEMS.slice(0, done)) drawItem(kind, SNOW_X, GOAL[kind]);
    if (hit) puff(SNOW_X, GOAL[ITEMS[done - 1]], 8);

    pose = { name: "lift", x: HOME, lift: 0 };
    if (turn < ITEMS.length) {
      const kind = ITEMS[turn], look = { scarf: "folded", eyes: "coal", buttons: "coal" }[kind] || kind;
      const at = ([x, y]) => [HOME + x, H - 60 + y], [lx, ly] = at(HELD[kind].lift), [tx, ty] = at(HELD[kind].toss);
      if (local < HOLD) {
        const p = clamp(local / 240), dip = local > HOLD - 130 ? 1 : 0;   // 던지기 직전 살짝 움츠림
        pose.breath = dip;
        if (kind === "head") {   // 손 위에서 눈을 뭉쳐 키움
          const q = Math.round(3 + 6 * p);
          pose.front = () => drawItem(kind, lx - 3 + 3 * p, ly + 9 - q + dip, q);
          if (p < 1 && Math.random() < .5) puff(lx, ly + 4, 1);
        } else if (p < 1) {      // 등 뒤에서 꺼냄
          pose.behind = () => drawItem(look, HOME + 26 + (lx - HOME - 26) * ease(p), ly + 3 * (1 - p));
          return pose;
        } else pose.front = () => drawItem(look, lx, ly + dip);
        if (kind !== "scarf") pose.paw = PAW.lift;
      } else {
        pose.name = "toss";
        const swing = clamp((local - HOLD) / SWING), p = clamp((local - HOLD - SWING) / (FLY - SWING));
        if (swing < 1) {         // 손에 붙은 채 같이 올라감
          pose.front = () => drawItem(look, lx + (tx - lx) * swing, ly + (ty - ly) * swing);
          if (kind !== "scarf") pose.paw = PAW.toss;
        } else if (p < 1) {      // 손을 떠나 날아감
          const x = tx + (SNOW_X - tx) * p, y = ty + (GOAL[kind] - ty) * p - 4 * 11 * p * (1 - p);
          pose.front = () => drawItem(p > .55 ? kind : look, x, y);
          if (!reduced && p < .5) pose.lift = 1;
        }
      }
    }
    return pose;
  }

  // ---- 소화전 눈 치우기: 눈더미를 삽으로 네 번 퍼서, 뒤로 돌아 쏟으면 묻혀 있던 소화전이 드러난다 ----
  const HYD_X = 98, SCOOP = 1500, SCOOPS = 4, DIG_DONE = SCOOP * SCOOPS + 200;
  const PILE = [[33, 25], [25, 23], [16, 21], [8, 19], [3, 17]];   // 퍼낸 횟수별 눈더미 [높이, 반너비]
  function drawHydrant(cx) {
    const line = "#50231c", red = "#d8352c", dark = "#a3221d", light = "#ee5b4d", cap = "#ffd23f";
    rect(cx - 9, H - 6, 19, 5, line); rect(cx - 8, H - 5, 17, 3, red); rect(cx - 8, H - 5, 17, 1, light);        // 받침
    for (const d of [-12, 7]) {                                                                                // 양옆 방수구
      rect(cx + d, H - 24, 6, 9, line); rect(cx + d + 1, H - 23, 4, 7, cap); rect(cx + d + 1, H - 18, 4, 2, "#d9a21b");
    }
    rect(cx - 7, H - 29, 15, 24, line); rect(cx - 6, H - 29, 13, 23, red);                                      // 몸통
    rect(cx - 5, H - 27, 2, 20, light); rect(cx + 5, H - 28, 2, 22, dark);
    rect(cx - 4, H - 40, 9, 4, line); rect(cx - 3, H - 39, 7, 3, red); rect(cx - 2, H - 43, 5, 4, line); rect(cx - 1, H - 42, 3, 3, cap);                                          // 꼭대기 너트
    disc(cx, H - 30, 8, line, 0); disc(cx, H - 30, 7, red, 0); rect(cx - 4, H - 35, 2, 4, light);              // 둥근 뚜껑
    rect(cx - 9, H - 30, 19, 4, line); rect(cx - 8, H - 29, 17, 2, red); rect(cx - 8, H - 29, 17, 1, light);
    disc(cx, H - 17, 4, line); disc(cx, H - 17, 3, "#e9edf2"); rect(cx - 1, H - 18, 3, 3, "#8b97a5");           // 앞 방수구
  }
  function drawPile(cx, h, half) {
    for (let x = Math.ceil(cx - half); x <= cx + half; x++) {
      const u = (x - cx) / half, top = Math.round(h * Math.pow(Math.max(0, 1 - u * u), .7) + Math.sin(x * .9) * Math.min(1, h / 12));
      if (top < 1) continue;
      const dark = Math.min(top, Math.round(h * Math.min(1, Math.max(0, (u - .2) / .55))));   // 오른쪽 아래로 갈수록 그늘
      rect(x, H - 1 - top, 1, top, SN.snow); rect(x, H - 1 - dark, 1, dark, SN.shade);
      rect(x, H - 2 - top, 1, 1, SN.line);
      if (u <= .2 && (x * 7 + 3) % 11 === 0 && top > 8) rect(x, H - 1 - Math.round(top * .55), 2, 1, SN.shade);
    }
  }
  // 삽: (ax, ay) 손잡이 끝 → (bx, by) 날이 붙는 곳. blade: "down" 비스듬히 아래로, "flat" 눈을 받쳐 듦
  function drawShovel(ax, ay, bx, by, blade, load) {
    const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay), 1);
    for (let p = 0; p < 2; p++) for (let k = 0; k <= n; k++) {
      const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n;
      if (p) rect(x + 1, y + 1, 1, 1, "#d99a4e"); else rect(x, y, 3, 3, "#50231c");
    }
    const steel = "#7fa6d9", hi = "#c9dcf5", edge = "#2f4668";
    if (blade === "down") for (let k = 0; k < 9; k++) { rect(bx + k - 1, by + k - 2, 7, 2, edge); rect(bx + k, by + k - 2, 4, 1, k < 7 ? steel : hi); }
    if (blade === "flat") {
      if (load) { disc(bx + 7, by, 6, SN.line, 0); disc(bx + 7, by, 5, SN.snow, 0); }
      rect(bx, by, 15, 4, edge); rect(bx + 1, by + 1, 13, 2, steel); rect(bx + 12, by + 1, 2, 2, hi);
    }
  }
  // 팔: 몸 그림(digA~C)에는 팔이 없고, 삽 각도에 맞춰 여기서 그린다. 뒷손은 자루 끝, 앞손은 자루 중간을 쥔다
  const ARM = { line: "#50231c", skin: "#fde7bd", shade: "#f5b583", sleeve: "#f47b2c" };
  function drawArm(x1, y1, x2, y2) {
    const n = Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1));
    for (const [c, rad] of [[ARM.line, 3], [ARM.skin, 2]]) for (let k = 0; k <= n; k++)
      disc(Math.round(x1 + (x2 - x1) * k / n), Math.round(y1 + (y2 - y1) * k / n), rad, k < n * .35 && rad === 2 ? ARM.sleeve : c);
  }
  function drawPaw(x, y) { x = Math.round(x); y = Math.round(y); disc(x, y, 3, ARM.line); disc(x, y, 2, ARM.skin); rect(x - 1, y + 2, 3, 1, ARM.shade); rect(x, y - 1, 1, 2, ARM.shade); }
  // ox, oy = 그림의 왼쪽 위. (gx, gy) 자루 끝, (bx, by) 날이 붙는 곳은 64x64 그림 기준
  function holdShovel(ox, oy, gx, gy, bx, by, blade, load) {
    const on = k => [ox + gx + (bx - gx) * k, oy + gy + (by - gy) * k], [rx, ry] = on(.12), [fx, fy] = on(.62);
    drawArm(ox + 38, oy + 42, fx, fy);
    drawShovel(ox + gx, oy + gy, ox + bx, oy + by, blade, load);
    drawPaw(fx + 1, fy + 1);
    drawArm(ox + 31, oy + 42, rx, ry);
    drawPaw(rx + 1, ry + 1);
  }
  let dug = 0;
  function digScene(t) {
    const ease = p => p * p * (3 - 2 * p), clamp = p => Math.min(1, Math.max(0, p));
    const local = t % SCOOP, turn = Math.min(SCOOPS, Math.floor(t / SCOOP)), digging = turn < SCOOPS;
    const fall = digging ? ease(clamp((local - 420) / 300)) : 0;             // 삽을 들어 올릴 때 눈더미가 내려앉음
    const from = PILE[turn], to = PILE[Math.min(SCOOPS, turn + 1)];
    rect(0, H - 1, W, 1, SN.shade); rect(0, H - 2, W, 1, SN.snow);
    drawHydrant(HYD_X);
    drawPile(HYD_X, from[0] + (to[0] - from[0]) * fall, from[1] + (to[1] - from[1]) * fall);
    const landed = turn + (digging && local > 1120 ? 1 : 0);
    if (landed) drawPile(3, 2 + landed * 2.5, 9 + landed * 2);               // 뒤쪽에 쌓이는 눈
    if (landed > dug) { dug = landed; puff(5, H - 6, 6); }

    const HOME = 8, mix = (a, b, p) => a + (b - a) * p;
    if (!digging) {                                                          // 끝난 뒤: 삽은 옆에 꽂아 둠
      drawShovel(73, H - 34, 73, H - 10, "", false);
      rect(70, H - 11, 9, 9, "#2f4668"); rect(71, H - 10, 7, 8, "#7fa6d9"); rect(70, H - 36, 9, 3, "#50231c"); rect(71, H - 35, 7, 1, "#d99a4e");
      return { name: "base", x: HOME, lift: 0 };
    }
    if (local < 420) {                                                       // 푹 찔러 넣기
      const p = ease(clamp((local - 120) / 220)), dx = Math.round(5 * p);
      if (local > 300 && local < 380) puff(HOME + 72, H - 8, 2);
      return { name: p > .5 ? "digB" : "digA", x: HOME + dx, lift: 0, front: () => holdShovel(HOME + dx, H - 60, 31, 42, 60, 52, "down") };
    }
    if (local < 760) {                                                       // 눈을 떠서 들기
      const p = ease(clamp((local - 420) / 200));
      return { name: "digC", x: HOME, lift: 0, breath: local > 660 ? 1 : 0, front: () => holdShovel(HOME, H - 60, mix(31, 32, p), mix(43, 47, p), 59, mix(50, 39, p), "flat", true) };
    }
    const back = local < 1320;                                               // 뒤로 돌아(좌우 뒤집기) 눈더미에 쏟고, 다시 돌아온다
    const tip = ease(clamp((local - 900) / 120)), q = clamp((local - 960) / 160);
    const lift = !reduced && (local < 840 || (local >= 1320 && local < 1400)) ? 1 : 0, oy = H - 60 - lift;
    return {
      name: "digC", x: HOME, flip: back, lift, breath: tip > .5 && back ? 1 : 0,
      front: () => {
        if (back) holdShovel(HOME, oy, mix(32, 31, tip), mix(47, 42, tip), mix(59, 57, tip), mix(39, 46, tip), tip < .5 ? "flat" : "down", true);
        else { const p = clamp((local - 1320) / 180); holdShovel(HOME, oy, mix(32, 31, p), mix(47, 42, p), 59, mix(39, 50, p), p < .6 ? "flat" : "down", false); }
        if (back && tip >= .5 && q < 1) {                                    // 삽에서 미끄러져 떨어지는 눈
          const x = Math.round(HOME + 63 + 3 * q), y = Math.round(oy + 41 + 11 * q * q);
          for (const [c, g] of [[SN.line, 1], [SN.snow, 0]]) { disc(x, y, 3 + g, c); disc(x - 5, y - 2, 2 + g, c); disc(x + 4, y + 2, 2 + g, c); }
        }
      }
    };
  }
  function drawSnowfall() {
    for (let i = 0; i < 16; i++) {
      const y = (now * (.008 + i % 4 * .002) + i * 29) % (H + 4) - 2;
      rect((i * 37 + Math.sin(now / 900 + i) * 3 + W) % W, y, 1, 1, i % 3 ? "#dcebfa" : "#9fb8d4");
    }
  }

  function setLabel() {
    pet.setAttribute("aria-label", "일구: " + STATES[state].text + ". 누르면 동작이 바뀝니다");
  }

  const CHEER = 3299;   // 만세 시간: 점프 5번이 딱 끝나 바닥에 닿는 길이
  function render(dt) {
    ctx.clearRect(0, 0, W, H);
    const id = STATES[state].id, tool = id === "hose", since = now - stateAt;

    if (tool) {
      drawBox(fire > 0);
      if (fire > 0) {
        if (since > 250) spray();
        if (since > 1300) fire = Math.max(0, fire - dt / 4.75);   // 다 꺼지는 데 4.75초
        if (fire === 0) {
          stateAt = now;
          for (let i = 0; i < 22; i++) parts.push({ x: FIRE_X - 9 + Math.random() * 17, y: H - 4 - Math.random() * 8, vx: -3 + Math.random() * 6, vy: -9 - Math.random() * 9, g: 0, life: 1.6, c: C.smoke, s: 2 });
        }
      }
      if (fire > 0) drawFire(Math.pow(fire, .55));   // 오래 버티다가 끝에 잦아든다
    }

    const doneAt = { snow: SNOW_DONE, dig: DIG_DONE }[id], making = !tool && since < doneAt;
    let scene = null;
    if (!tool) { drawSnowfall(); scene = id === "snow" ? snowScene(since, dt) : digScene(since); }
    const happy = (!tool && !making && since < doneAt + CHEER) || (tool && fire === 0 && now - stateAt < CHEER);
    let x = tool ? HOSE_X : 8;
    let name = id, lift = 0, breath = Math.floor(now / 650) % 2;
    if (happy) {
      name = "jump"; breath = 0;
      if (!reduced) lift = Math.round(Math.abs(Math.sin((now - stateAt - (tool ? 0 : doneAt)) / 210)) * 10);
    } else {
      if (!tool || fire === 0) name = "base";   // 장면이 끝나면 옆에 가만히 서 있음
      if (name === "base" && now % 3600 < 140) name = "blink";
      if (making) { name = scene.name; x = scene.x; lift = scene.lift; breath = scene.breath || 0; }
      if (id === "snow" && since < 140 && now > 200 && !reduced) lift = 2;   // 클릭하면 살짝 튀어오름
    }
    if (tool && name !== "hose") drawHoseDown();
    if (making && scene.behind) scene.behind();
    const flip = making && scene.flip;
    if (flip) { ctx.save(); ctx.translate(2 * (x + 32), 0); ctx.scale(-1, 1); }   // 왼쪽을 보게 뒤집기
    drawPet(name, x, lift, breath);
    if (making && scene.front) scene.front();
    if (making && scene.paw) {
      const [px, py, pw, ph] = scene.paw;
      ctx.drawImage(img[name], px, py, pw, ph, x + px, H - 60 - lift + py, pw, ph);
    }
    if (flip) ctx.restore();

    for (const p of parts) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt;
      if (p.life > 0) rect(p.x, p.y, p.s, p.s, p.c);
    }
    parts = parts.filter(p => p.life > 0 && p.y < H && p.x < W);
  }

  // 눌러도 포커스를 받지 않게 한다 (검색창 안에 있어서 검색창 테두리가 같이 켜짐). 키보드 Tab 이동은 그대로 됨
  pet.addEventListener("mousedown", e => e.preventDefault());
  pet.addEventListener("click", () => {
    state = (state + 1) % STATES.length;
    stateAt = now; fire = 1; parts = []; landed = dug = 0;
    setLabel();
  });

  // 소개 영상이나 업데이트 소식 창에 가려진 동안은 첫 장면을 시작하지 않고 기다린다
  let started = false;
  function isCovered() {
    const b = pet.getBoundingClientRect();
    return !pet.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2));
  }

  let prev = null, acc = 0, raf = 0;
  function loop(ts) {
    if (prev === null) prev = ts;
    acc += Math.min(100, ts - prev); prev = ts;
    if (acc >= 40) {
      now += acc;
      if (!started && !(started = !isCovered())) stateAt = now;
      render(acc / 1000); acc = 0;
    }  // 초당 약 25장
    raf = requestAnimationFrame(loop);
  }

  Promise.all(Object.entries(SPRITES).map(([k, src]) => new Promise((ok, no) => {
    const im = new Image(); im.onload = () => { img[k] = im; ok(); }; im.onerror = no; im.src = src;
  }))).then(() => { 
    ctx.imageSmoothingEnabled = false;
    // 걷기 중간 장면: 미는 그림의 몸 + 기본 그림의 모은 다리
    const w = document.createElement("canvas"); w.width = w.height = 64;
    const g = w.getContext("2d");
    g.drawImage(img.push1, 0, 0, 64, 52, 0, 0, 64, 52);
    g.drawImage(img.base, 21, 52, 22, 12, 19, 52, 22, 12);
    img.walk = w;
    // 삽질용 몸: 앞으로 뻗은 팔을 지우고 가려져 있던 턱선과 옷을 채운다 (팔은 holdShovel이 그림)
    for (const [k, from] of [["digA", "push1"], ["digB", "push2"], ["digC", "lift"]]) {
      const d = document.createElement("canvas"); d.width = d.height = 64;
      const p = d.getContext("2d"), px = (x, y, w, h, c) => { p.fillStyle = c; p.fillRect(x, y, w, h); };
      p.drawImage(img[from], 0, 0);
      p.clearRect(40, 38, 24, 8); p.clearRect(45, 36, 19, 2); p.clearRect(46, 35, 18, 1);
      px(30, 36, 14, 1, ARM.skin); px(30, 37, 12, 1, ARM.shade);
      px(44, 36, 1, 1, ARM.line); px(42, 37, 2, 1, ARM.line); px(28, 38, 14, 1, ARM.line);
      px(31, 39, 8, 7, ARM.sleeve); px(39, 39, 1, 7, ARM.line);
      img[k] = d;
    }
    setLabel();
    // 홈 화면에서 보일 때만 움직인다 (다른 화면이거나 스크롤로 안 보이면 정지 → 배터리 절약)
    new IntersectionObserver(entries => {
      const visible = entries[entries.length - 1].isIntersecting;
      cancelAnimationFrame(raf); raf = 0; prev = null;
      if (visible) raf = requestAnimationFrame(loop);
    }).observe(pet);
  }).catch(() => {});
})();
