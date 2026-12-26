function normTr(text) {
  return text.toLocaleLowerCase("tr-TR").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ç/g, "c");
}
function parseNaturalDirective(rawText) {
  const t = normTr(rawText);
  const res = { summary: [] };
  if (/(sert kes|ani kes|direkt kes|cut punch|vurucu kes)/.test(t)) {
    res.transitionIn = /punch|vurucu/.test(t) ? "cut_punch" : "cut";
    res.transitionDuration = res.transitionIn === "cut_punch" ? 0.14 : 0;
    res.summary.push(`Ge\xE7i\u015F: ${res.transitionIn}`);
  } else if (/(zoom yap|icine gir|monitore dal|hizla yakinlas|zoom in)/.test(t)) {
    res.transitionIn = "zoom_in";
    res.transitionDuration = 0.24;
    res.summary.push("Ge\xE7i\u015F: zoom_in");
  } else if (/(sola kay|whip left|sola firla|sola gec)/.test(t)) {
    res.transitionIn = "whip_left";
    res.transitionDuration = 0.22;
    res.summary.push("Ge\xE7i\u015F: whip_left");
  } else if (/(saga kay|whip right|saga firla|saga gec)/.test(t)) {
    res.transitionIn = "whip_right";
    res.transitionDuration = 0.22;
    res.summary.push("Ge\xE7i\u015F: whip_right");
  } else if (/(flas|parla|flash)/.test(t)) {
    res.transitionIn = "flash";
    res.transitionDuration = 0.18;
    res.summary.push("Ge\xE7i\u015F: flash");
  } else if (/(yumusak gec|dissolve|eriyerek)/.test(t)) {
    res.transitionIn = "dissolve";
    res.transitionDuration = 0.3;
    res.summary.push("Ge\xE7i\u015F: dissolve");
  }
  if (/(gece ofis|gece olsun|karanlik ofis|gece modu)/.test(t)) {
    res.environment = "gunduz_night_exec";
    res.summary.push("Ortam: G\xFCnd\xFCz Gece Ofisi");
  } else if (/(gunduz ofis|aydinlik ofis|gun isigi)/.test(t)) {
    res.environment = "gunduz_daylight_creator";
    res.summary.push("Ortam: Ayd\u0131nl\u0131k G\xFCnd\xFCz Ofisi");
  }
  const gPatch = {};
  if (/(ampul|fikir|buldum|eureka)/.test(t)) {
    gPatch.expression = "idea";
    gPatch.lightbulb = true;
    res.summary.push("G\xFCnd\xFCz: Fikir ifadesi + Ampul");
  } else if (/(zafer|goz kirp|basparmak|harika|kazand)/.test(t)) {
    gPatch.expression = "victory";
    gPatch.gesture = "thumbs_up";
    res.summary.push("G\xFCnd\xFCz: Zafer ifadesi + Ba\u015Fparmak");
  } else if (/(panik|sok|kork|eyvah)/.test(t)) {
    gPatch.expression = "panic";
    gPatch.gesture = "panic_head";
    res.summary.push("G\xFCnd\xFCz: Panik ifadesi");
  } else if (/(dusun|soru isareti|acaba|merak)/.test(t)) {
    gPatch.expression = "thinking";
    gPatch.questionMark = true;
    gPatch.gesture = "chin_think";
    res.summary.push("G\xFCnd\xFCz: D\xFC\u015F\xFCnen ifade + ?");
  } else if (/(odaklan|ciddi|kulaklik)/.test(t)) {
    gPatch.expression = "focused";
    gPatch.headphones = true;
    res.summary.push("G\xFCnd\xFCz: Odaklanm\u0131\u015F + Kulakl\u0131k");
  } else if (/(uzgun|agla|moral bozuk)/.test(t)) {
    gPatch.expression = "sad";
    gPatch.gesture = "desk_lean";
    res.summary.push("G\xFCnd\xFCz: \xDCzg\xFCn ifade");
  } else if (/(sirit|telefon|hinzir)/.test(t)) {
    gPatch.expression = "smug";
    gPatch.handProp = "phone";
    gPatch.gesture = "hold_phone";
    res.summary.push("G\xFCnd\xFCz: S\u0131r\u0131tan + Telefon");
  }
  if (/(ekrani goster|monitore isaret|isaret et)/.test(t)) {
    gPatch.gesture = "point_screen";
    res.summary.push("G\xFCnd\xFCz jest: Ekran\u0131 i\u015Faret");
  }
  if (/(parlayan kalem|kalem tut)/.test(t)) {
    gPatch.handProp = /parla/.test(t) ? "glow_pen" : "pen";
    gPatch.gesture = "hold_pen";
    res.summary.push("G\xFCnd\xFCz aksesuar: Kalem");
  }
  if (Object.keys(gPatch).length > 0) res.gunduzPatch = gPatch;
  const sPatch = {};
  if (/(morar|kiz|sinirlen|ofke|patla)/.test(t)) {
    sPatch.expression = "angry";
    sPatch.angryPurple = true;
    sPatch.steam = true;
    res.summary.push("\xC7\xF6p Adam: \xD6fke morarmas\u0131 + Kulak buhar\u0131");
  } else if (/(sasir|sok)/.test(t)) {
    sPatch.expression = "shocked";
    res.summary.push("\xC7\xF6p Adam: \u015Ea\u015Fk\u0131n ifade");
  } else if (/(gulumse|mutlu|sevin)/.test(t)) {
    sPatch.expression = "big_smile";
    res.summary.push("\xC7\xF6p Adam: B\xFCy\xFCk g\xFCl\xFCmseme");
  } else if (/(supheli|inanma)/.test(t)) {
    sPatch.expression = "skeptical";
    res.summary.push("\xC7\xF6p Adam: \u015E\xFCpheli bak\u0131\u015F");
  }
  if (Object.keys(sPatch).length > 0) res.stickmanPatch = sPatch;
  if (/(kamera yaklas|yakin plan|yaklas)/.test(t)) {
    res.cameraAction = "zoom_in";
    res.summary.push("Kamera: Yakla\u015Fma keyframe\u2019i");
  } else if (/(kamera uzaklas|genis plan|uzaklas|geri cekil)/.test(t)) {
    res.cameraAction = "zoom_out";
    res.summary.push("Kamera: Geni\u015F plan keyframe\u2019i");
  } else if (/(sola don|soldan bak)/.test(t)) {
    res.cameraAction = "orbit_left";
    res.summary.push("Kamera: Sola 3/4 a\xE7\u0131");
  } else if (/(saga don|sagdan bak)/.test(t)) {
    res.cameraAction = "orbit_right";
    res.summary.push("Kamera: Sa\u011Fa 3/4 a\xE7\u0131");
  }
  return res;
}
export {
  parseNaturalDirective
};
