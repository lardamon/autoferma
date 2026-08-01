import bpy
import json
import os
from pathlib import Path
from mathutils import Vector


source = Path(os.environ.get("CAR_WEB_GLB", r"D:\CAR\web-prototype\car-prototype.glb"))
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(source))

meshes = [obj for obj in bpy.data.objects if obj.type == "MESH"]
corners = [obj.matrix_world @ Vector(corner) for obj in meshes for corner in obj.bound_box]
minimum = [min(point[index] for point in corners) for index in range(3)]
maximum = [max(point[index] for point in corners) for index in range(3)]

print("WEB_VERIFY=" + json.dumps({
    "meshes": len(meshes),
    "triangles": sum(len(obj.data.loop_triangles) for obj in meshes),
    "materials": len(bpy.data.materials),
    "bounds_min": [round(value, 4) for value in minimum],
    "bounds_max": [round(value, 4) for value in maximum],
    "bytes": source.stat().st_size,
}, ensure_ascii=False))
