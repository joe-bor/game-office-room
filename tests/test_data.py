import json, math, unittest
from pathlib import Path
from jsonschema import Draft202012Validator
ROOT=Path(__file__).resolve().parents[1]
def load(path): return json.loads((ROOT/path).read_text())
def val(m): return m['value']
class Foundation(unittest.TestCase):
    def setUp(self):
        self.room=load('data/room.json'); self.items=load('data/furniture.json'); self.layouts=[load('data/layouts/'+x+'.json') for x in ['current','dual-workstation']]
    def test_schemas(self):
        for name,doc in [('equipment',load('data/equipment.json')),('equipment-placements',load('data/equipment-placements.json')),('room',self.room),('furniture',self.items),*[( 'layout',l) for l in self.layouts]]:
            schema=load('schemas/'+name+'.schema.json'); Draft202012Validator.check_schema(schema); Draft202012Validator(schema).validate(doc)
    def test_configuration_schema(self):
        schema = load('schemas/configuration.schema.json')
        Draft202012Validator.check_schema(schema)
        validator = Draft202012Validator(schema)
        placements = load('data/equipment-placements.json')
        equipment = {spec['id'] for spec in load('data/equipment.json')['items']}
        for layout in self.layouts:
            devices = placements[layout['id']]
            self.assertEqual(set(devices), equipment)
            poses = {key: val(pose) for key, pose in devices.items()}
            for item in layout['instances']:
                position = val(item['position'])
                if position:
                    poses[item['id']] = dict(x=position[0], z=position[2], yaw=val(item['rotationY']))
            config = dict(schemaVersion='1.0.0', name='Example', units='in', baseId=layout['id'], poses=poses)
            validator.validate(config)
            poses['I01']['height'] = val(self.items['items'][0]['photographedConfiguration']['tabletopTop'])
            validator.validate(config)
            poses['tower']['height'] = poses['I01']['height']
            self.assertFalse(validator.is_valid(config))

    def test_architecture(self):
        L,W,H=[val(self.room['dimensions'][k]) for k in ['length','width','height']]; walls={w['id']:w for w in self.room['walls']}; self.assertEqual(len(self.room['walls']),4); self.assertEqual(set(walls),set('ABCD'))
        for k,w in walls.items(): self.assertEqual(val(w['length']),L if k in 'AB' else W); self.assertEqual(val(w['height']),H)
        a=walls['A']['window']; self.assertEqual(val(a['width']),L); self.assertEqual(val(a['bottomY'])+val(a['height']),H); self.assertEqual(val(a['topY']),H)
        b=walls['B']['glass']; self.assertEqual(val(b['panelWidth'])*b['panelCount'],L); self.assertEqual(val(b['nominalOpening']),2*val(b['panelWidth'])); self.assertEqual(val(b['height']),H)
    def test_layouts(self):
        furniture={f['id']:f for f in self.items['items']}; self.assertEqual(len(furniture),len(self.items['items'])); self.assertNotEqual(self.layouts[0]['id'],self.layouts[1]['id'])
        L,W,H=[val(self.room['dimensions'][k]) for k in ['length','width','height']]
        for layout in self.layouts:
            instances={i['id']:i for i in layout['instances']}; self.assertEqual(len(instances),len(layout['instances'])); self.assertEqual(set(furniture),{i['furnitureId'] for i in instances.values()}); bounds={}
            allowed=set()
            for overlap in layout['allowedOverlaps']:
                pair=frozenset(overlap['instances']); self.assertTrue(pair<=instances.keys()); allowed.add(pair)
            for i in instances.values():
                self.assertIn(i['furnitureId'],furniture)
                if i['parentId'] is not None: self.assertIn(i['parentId'],instances); self.assertNotEqual(i['id'],i['parentId'])
                visited={i['id']}; parent=i['parentId']
                while parent is not None:
                    self.assertNotIn(parent,visited); visited.add(parent); parent=instances[parent]['parentId']
                p=val(i['position']); r=val(i['rotationY']); self.assertEqual(p is None,r is None)
                if p is None: continue
                self.assertIsNone(i['parentId']); x,y,z=p; self.assertTrue(0<=y<=H)
                f=furniture[i['furnitureId']]['dimensions']; w,d=val(f['width']),val(f['depth']); self.assertIsNotNone(w); self.assertIsNotNone(d)
                c,s=abs(math.cos(math.radians(r))),abs(math.sin(math.radians(r))); hx=(w*c+d*s)/2; hz=(w*s+d*c)/2; box=(x-hx,x+hx,z-hz,z+hz); bounds[i['id']]=box
                self.assertTrue(box[0]>=-1e-8 and box[1]<=L+1e-8 and box[2]>=-1e-8 and box[3]<=W+1e-8,(i['id'],box))
            for j,(a,b) in enumerate(bounds.items()):
                for c,d in list(bounds.items())[j+1:]:
                    if min(b[1],d[1])-max(b[0],d[0])>1e-8 and min(b[3],d[3])-max(b[2],d[2])>1e-8: self.assertIn(frozenset([a,c]),allowed)
        self.assertEqual(self.layouts[0]['instances'][0],self.layouts[1]['instances'][0]); self.assertEqual(self.layouts[0]['instances'][2]['wall'],'B'); self.assertEqual(self.layouts[1]['instances'][2]['wall'],'D')
if __name__=='__main__': unittest.main()
