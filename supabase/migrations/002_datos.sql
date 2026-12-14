-- alve · datos iniciales: el catálogo del diseño.
-- Precios de ejemplo del prototipo y stock en 0: Oliver los ajusta desde el panel antes de vender.
insert into public.productos (id, marca, nombre, corto, precio, tachado, stock, alerta, tono, paso, tamano, pieles, necesidades, detalle, orden) values
('clean', 'Round Lab', '1025 Dokdo Cleanser', 'Limpia suave, sin tirantez.', 119000, 0, 0, 3, 'rosa', 1, '150 ml', '{Todas}', '{}', '{}', 10),
('zpp', 'medicube', 'Zero Pore Pad 2.0', 'Afina poros y suaviza la textura.', 189000, 215000, 0, 3, 'rosa', 2, '70 pads', '{Grasa,Mixta,Normal}', '{poros}', $j${
  "que": "Pads de doble cara empapados en una esencia exfoliante suave. Limpian el poro por dentro y alisan la superficie, así la piel se ve más pareja y los poros más finos.",
  "results": ["Poros más finos", "Textura más lisa", "Menos brillo"],
  "piel": "Ideal para piel grasa o mixta. Si tu piel es sensible, empezá 2 veces por semana y nunca junto con otros exfoliantes.",
  "ing": [["AHA (ácido láctico)", "Exfolia la capa de arriba y suaviza la textura."], ["BHA (ácido salicílico)", "Entra en el poro y ayuda a sacar el exceso de sebo."], ["Centella asiática", "Calma la piel después de exfoliar."]],
  "uso": [["hand", "Después de limpiar", "Pasá el lado texturado por la cara, sin frotar fuerte."], ["flip", "Dale vuelta", "Usá el lado suave para emparejar y calmar."], ["drop", "Dejá absorber", "No enjuagues. Seguí con sérum y crema."], ["sun", "De día, protector", "Si exfoliás, el protector solar no es opcional."]],
  "freq": "Empezá 3 noches por semana. Si tu piel lo tolera bien, podés usarlo todas las noches.",
  "paso": "Va en el paso 2, después de limpiar y antes del sérum. Mejor de noche."
}$j$::jsonb, 20),
('anua', 'Anua', 'Heartleaf 77% Soothing Toner', 'Calma rojeces y granitos.', 159000, 0, 0, 3, 'menta', 2, '250 ml', '{Sensible,Grasa,Mixta}', '{acne}', '{}', 30),
('pdrn', 'medicube', 'PDRN Pink Peptide Serum', 'Da glow y mejora la elasticidad.', 219000, 0, 0, 3, 'rosa', 3, '30 ml', '{Todas}', '{glow}', '{}', 40),
('snail', 'COSRX', 'Advanced Snail 96 Mucin Essence', 'Hidrata y repara la barrera.', 149000, 0, 0, 3, 'rosa', 3, '100 ml', '{Todas}', '{hidratacion}', '{}', 50),
('tor', 'Torriden', 'DIVE-IN Serum', 'Hidratación profunda con hialurónico.', 169000, 0, 0, 3, 'menta', 3, '50 ml', '{Todas}', '{hidratacion}', '{}', 60),
('cent', 'SKIN1004', 'Centella Ampoule', 'Calma la piel con tendencia acneica.', 155000, 0, 0, 3, 'rosa', 3, '55 ml', '{Grasa,Sensible}', '{acne}', '{}', 70),
('col', 'medicube', 'Collagen Night Wrapping Mask', 'Piel firme y luminosa al despertar.', 199000, 0, 0, 3, 'menta', 4, '75 ml', '{Normal,Seca,Mixta}', '{glow}', '{}', 80),
('vitc', 'medicube', 'Deep Vita C Capsule Cream', 'Unifica el tono y atenúa manchas.', 209000, 0, 0, 3, 'menta', 4, '55 g', '{Todas}', '{manchas}', '{}', 90),
('sun', 'Beauty of Joseon', 'Relief Sun SPF50+', 'Protector liviano, sin rastro blanco.', 129000, 0, 0, 3, 'menta', 5, '50 ml', '{Todas}', '{}', '{}', 100)
on conflict (id) do nothing;

insert into public.packs (id, nombre, descripcion, items, precio, tono, orden) values
('p-poros', 'Rutina poros', 'Limpieza, pads exfoliantes y protector: lo básico para poros más finos.', '{clean,zpp,sun}', 385000, 'rosa', 10),
('p-glow', 'Rutina glow', 'Limpieza, sérum de péptidos, mascarilla de noche y protector.', '{clean,pdrn,col,sun}', 586000, 'rosa', 20),
('p-calma', 'Rutina calma', 'Tónico, ampolla de centella y sérum hidratante para piel sensible o con granitos.', '{anua,cent,tor}', 425000, 'menta', 30)
on conflict (id) do nothing;
