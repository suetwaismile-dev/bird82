"""
High-detail 3D micro-diorama builder for Group A (V4 — Organic Sculpted Animals & Refined Architecture):
- Sculpted Sika Deer (梅花鹿) with smooth Catmull-Clark organic torso, S-curved neck,
  tapered muzzle, black nose, leaf-shaped ears, folded slender legs, antlers on stag, and spotted coat UVs
- Sculpted Crouching Tabby Cat (伏地橘猫) in stalking posture with arched spine, sculpted feline head/snout,
  hollowed ears, tucked paws, S-curved fluffy tail, and amber slit-pupil eyes
- Sculpted Zebra Finches (珍珠鸟) with plump smooth teardrop bodies, layered drooping wet wings,
  tail fan, delicate legs, tiny bright eyes, and dedicated orange-beak/cheek/barred-tail UVs
- Refined courtyard architecture: bell pavilion upturned eaves & tile ribs, brick wall pilasters,
  moss/grass tufts softening flagstone borders, continuous curved pine trunks & lush foliage

Run via:
  /Applications/Blender.app/Contents/MacOS/Blender --background --python room/src/build_courtyard.py
"""
import math
import os
import gzip
import random
import bpy
import bmesh
from mathutils import Vector, Euler

random.seed(8204)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_GLB = os.path.join(ROOT, "src", "courtyard.glb")
OUT_GZ = os.path.join(ROOT, "a", "courtyard.gz")

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def make_mat(name, rgba, roughness=0.75, metallic=0.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (rgba[0], rgba[1], rgba[2], 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
    return m


MATS = {
    "M_wall_yellow": make_mat("M_wall_yellow", (0.72, 0.54, 0.23), 0.88),
    "M_wall_grey": make_mat("M_wall_grey", (0.38, 0.39, 0.37), 0.88),
    "M_roof_tile": make_mat("M_roof_tile", (0.16, 0.18, 0.20), 0.62),
    "M_door_red": make_mat("M_door_red", (0.42, 0.09, 0.07), 0.60),
    "M_wood_dark": make_mat("M_wood_dark", (0.17, 0.10, 0.06), 0.74),
    "M_brass": make_mat("M_brass", (0.48, 0.35, 0.14), 0.42, 0.80),
    "M_lamp_glow": make_mat("M_lamp_glow", (1.00, 0.80, 0.42), 0.20),
    "M_stone_wet": make_mat("M_stone_wet", (0.26, 0.28, 0.29), 0.26),
    "M_stone_carved": make_mat("M_stone_carved", (0.42, 0.41, 0.38), 0.78),
    "M_lawn": make_mat("M_lawn", (0.13, 0.20, 0.11), 0.90),
    "M_bark": make_mat("M_bark", (0.20, 0.14, 0.09), 0.90),
    "M_pine_needle": make_mat("M_pine_needle", (0.12, 0.22, 0.12), 0.84),
    "M_bush_leaf": make_mat("M_bush_leaf", (0.13, 0.21, 0.12), 0.84),
    "M_bronze": make_mat("M_bronze", (0.23, 0.28, 0.21), 0.42, 0.75),
    "M_metal_dark": make_mat("M_metal_dark", (0.13, 0.14, 0.16), 0.45, 0.65),
    # Dedicated animal materials
    "M_deer_coat": make_mat("M_deer_coat", (0.50, 0.34, 0.20), 0.78),
    "M_deer_belly": make_mat("M_deer_belly", (0.64, 0.56, 0.44), 0.84),
    "M_deer_antler": make_mat("M_deer_antler", (0.60, 0.52, 0.40), 0.62),
    "M_animal_dark": make_mat("M_animal_dark", (0.05, 0.04, 0.04), 0.22),
    "M_cat_coat": make_mat("M_cat_coat", (0.60, 0.33, 0.14), 0.80),
    "M_cat_white": make_mat("M_cat_white", (0.72, 0.66, 0.56), 0.84),
    "M_cat_nose": make_mat("M_cat_nose", (0.56, 0.32, 0.28), 0.48),
    "M_cat_eye": make_mat("M_cat_eye", (0.90, 0.66, 0.16), 0.16),
    "M_finch_plumage": make_mat("M_finch_plumage", (0.45, 0.40, 0.36), 0.72),
    "M_finch_belly": make_mat("M_finch_belly", (0.84, 0.80, 0.74), 0.78),
    "M_finch_beak": make_mat("M_finch_beak", (0.96, 0.32, 0.09), 0.38),
    "M_finch_cheek": make_mat("M_finch_cheek", (0.86, 0.42, 0.16), 0.65),
    "M_finch_tail": make_mat("M_finch_tail", (0.20, 0.19, 0.19), 0.70),
    # Props
    "M_cage_pink": make_mat("M_cage_pink", (0.86, 0.20, 0.45), 0.38),
    "M_cage_blue": make_mat("M_cage_blue", (0.10, 0.41, 0.74), 0.38),
    "M_sign_wood": make_mat("M_sign_wood", (0.80, 0.72, 0.54), 0.72),
    "M_box_cardboard": make_mat("M_box_cardboard", (0.54, 0.42, 0.26), 0.84),
    "M_water": make_mat("M_water", (0.12, 0.16, 0.19), 0.08),
}


def smooth_mesh(mesh):
    for p in mesh.polygons:
        p.use_smooth = True


def apply_box_uv(bm, scale_u=0.5, scale_v=None, norm_z=None):
    if scale_v is None:
        scale_v = scale_u
    uv_layer = bm.loops.layers.uv.verify()
    for face in bm.faces:
        n = face.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in face.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                u, v = co.x * scale_u, co.y * scale_v
            elif ax >= ay and ax >= az:
                u = co.y * scale_u
                v = (co.z / norm_z + 0.5) if norm_z else co.z * scale_v
            else:
                u = co.x * scale_u
                v = (co.z / norm_z + 0.5) if norm_z else co.z * scale_v
            loop[uv_layer].uv = (u, v)


def apply_upright_front_uv(bm, w, h):
    uv_layer = bm.loops.layers.uv.verify()
    for face in bm.faces:
        for loop in face.loops:
            co = loop.vert.co
            loop[uv_layer].uv = (co.x / w + 0.5, co.z / h + 0.5)


def link_obj(obj, parent=None):
    scene.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    return obj


def make_empty(name, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None)
    e.location = loc
    e.rotation_euler = rot
    return link_obj(e, parent)


def add_box(name, size, loc, mat_key, rot=(0, 0, 0), parent=None, bevel=0.0, uv_scale=0.5, norm_z=False, upright_front=False):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect="EDGES", clamp_overlap=True)
    bm.normal_update()
    if upright_front:
        apply_upright_front_uv(bm, size[0], size[2])
    else:
        apply_box_uv(bm, scale_u=uv_scale, norm_z=size[2] if norm_z else None)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(MATS[mat_key])
    return link_obj(obj, parent)


def add_cyl(name, r1, r2, depth, segs, loc, mat_key, rot=(0, 0, 0), parent=None, uv_scale=0.7, smooth=False):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=depth)
    bm.normal_update()
    apply_box_uv(bm, uv_scale)
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        smooth_mesh(mesh)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(MATS[mat_key])
    return link_obj(obj, parent)


def add_ellipsoid(name, radii, loc, mat_key, rot=(0, 0, 0), segs=16, rings=10, parent=None, uv_scale=1.5):
    """Smooth UV-sphere sculpted into an organic ellipsoid."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0)
    bmesh.ops.scale(bm, vec=Vector(radii), verts=bm.verts)
    bm.normal_update()
    apply_box_uv(bm, uv_scale)
    bm.to_mesh(mesh)
    bm.free()
    smooth_mesh(mesh)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(MATS[mat_key])
    return link_obj(obj, parent)


def add_lofted_organic(name, sections, segs, mat_key, parent=None, closed_tips=True, smooth=True, uv_scale=1.2):
    """
    Create a smooth, continuous organic lofted body from cross-section ellipses:
      sections = [(Vector(x,y,z), rx, ry, rot_euler_or_None), ...]
    where the centerline flows from section[0] to section[-1] and rx/ry define
    local width & vertical profile perpendicular to the centerline!
    """
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()
    rings = []
    n_pts = len(sections)
    cum = 0.0
    v_list = []

    for i, sec in enumerate(sections):
        pt = Vector(sec[0])
        rw = sec[1]
        rh = sec[2]
        if i > 0:
            cum += (pt - Vector(sections[i - 1][0])).length
        v_list.append(cum * uv_scale)

        if i == 0:
            tan = (Vector(sections[1][0]) - pt).normalized()
        elif i == n_pts - 1:
            tan = (pt - Vector(sections[i - 1][0])).normalized()
        else:
            tan = (Vector(sections[i + 1][0]) - Vector(sections[i - 1][0])).normalized()

        up_ref = Vector((0, 0, 1)) if abs(tan.z) < 0.92 else Vector((0, 1, 0))
        right = tan.cross(up_ref).normalized()
        up = right.cross(tan).normalized()

        ring = []
        for s in range(segs):
            ang = (s / segs) * math.pi * 2.0
            v_pos = pt + right * (math.cos(ang) * rw) + up * (math.sin(ang) * rh)
            ring.append(bm.verts.new(v_pos))
        rings.append(ring)

    for i in range(n_pts - 1):
        r0, r1 = rings[i], rings[i + 1]
        v0, v1 = v_list[i], v_list[i + 1]
        for s in range(segs):
            sn = (s + 1) % segs
            face = bm.faces.new([r0[s], r0[sn], r1[sn], r1[s]])
            u0, u1 = s / segs, (s + 1) / segs
            for loop, uv in zip(face.loops, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]):
                loop[uv_layer].uv = uv

    if closed_tips:
        # Tapered rounded end-caps via center vertex
        p_start = Vector(sections[0][0])
        p_end = Vector(sections[-1][0])
        t0 = (Vector(sections[1][0]) - p_start).normalized()
        t1 = (p_end - Vector(sections[-2][0])).normalized()
        c0 = bm.verts.new(p_start - t0 * min(sections[0][1], sections[0][2]) * 0.45)
        c1 = bm.verts.new(p_end + t1 * min(sections[-1][1], sections[-1][2]) * 0.45)
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new([rings[0][sn], rings[0][s], c0])
            bm.faces.new([rings[-1][s], rings[-1][sn], c1])

    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        smooth_mesh(mesh)
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(MATS[mat_key])
    return link_obj(obj, parent)


def add_curved_tube(name, points_radii, segs, mat_key, parent=None, irregularity=0.06, smooth=True):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()
    rings = []
    n_pts = len(points_radii)
    cum_len = 0.0
    prev_p = points_radii[0][0]
    v_coords = []

    for i, (pt, rad) in enumerate(points_radii):
        if i > 0:
            cum_len += (pt - prev_p).length
        prev_p = pt
        v_coords.append(cum_len * 0.7)

        if i == 0:
            tangent = (points_radii[1][0] - pt).normalized()
        elif i == n_pts - 1:
            tangent = (pt - points_radii[i - 1][0]).normalized()
        else:
            tangent = (points_radii[i + 1][0] - points_radii[i - 1][0]).normalized()

        ref = Vector((1, 0, 0)) if abs(tangent.x) < 0.85 else Vector((0, 1, 0))
        side1 = tangent.cross(ref).normalized()
        side2 = tangent.cross(side1).normalized()

        ring = []
        for s in range(segs):
            ang = (s / segs) * math.pi * 2.0
            r_j = rad * (1.0 + irregularity * math.sin(ang * 3.0 + i * 1.4))
            v_pos = pt + (side1 * math.cos(ang) + side2 * math.sin(ang)) * r_j
            ring.append(bm.verts.new(v_pos))
        rings.append(ring)

    for i in range(n_pts - 1):
        r0, r1 = rings[i], rings[i + 1]
        v0, v1 = v_coords[i], v_coords[i + 1]
        for s in range(segs):
            sn = (s + 1) % segs
            face = bm.faces.new([r0[s], r0[sn], r1[sn], r1[s]])
            u0, u1 = s / segs, (s + 1) / segs
            for loop, uv in zip(face.loops, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]):
                loop[uv_layer].uv = uv

    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        smooth_mesh(mesh)
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(MATS[mat_key])
    return link_obj(obj, parent)


def add_card_cluster(name, cards, mat_key, loc, parent=None):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()
    for pos, (w, h), (rx, ry, rz) in cards:
        mat_r = Euler((rx, ry, rz), "XYZ").to_matrix()
        p = Vector(pos)
        corners = [
            Vector((-w * 0.5, 0, -h * 0.5)),
            Vector((w * 0.5, 0, -h * 0.5)),
            Vector((w * 0.5, 0, h * 0.5)),
            Vector((-w * 0.5, 0, h * 0.5)),
        ]
        verts = [bm.verts.new(p + mat_r @ c) for c in corners]
        face = bm.faces.new(verts)
        for loop, uv in zip(face.loops, [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]):
            loop[uv_layer].uv = uv
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.data.materials.append(MATS[mat_key])
    return link_obj(obj, parent)


root_grp = make_empty("Courtyard_Root")

# =========================================================================
# 1. GROUND: Wet flagstone paving + curb stones + undulating lawn + border tufts
# =========================================================================
add_box("G_path_outer", (3.6, 5.2, 0.08), (0.0, -1.5, -0.04), "M_stone_wet", parent=root_grp, uv_scale=0.65)
add_box("G_path_inner", (2.4, 6.4, 0.07), (0.0, 4.6, -0.035), "M_stone_wet", parent=root_grp, uv_scale=0.65)
add_box("G_path_left", (3.6, 1.7, 0.06), (-2.3, 5.4, -0.03), "M_stone_wet", parent=root_grp, uv_scale=0.65)
for side_x in (-1.22, 1.22):
    add_box(f"G_curb_{side_x}", (0.12, 6.4, 0.07), (side_x, 4.6, 0.02), "M_stone_carved", parent=root_grp, bevel=0.015, uv_scale=0.8)
for i in range(11):
    y_pos = -3.0 + i * 0.92
    add_box(f"G_slab_{i}", (2.15, 0.85, 0.028), (0.0, y_pos, 0.012), "M_stone_wet", parent=root_grp, bevel=0.01, uv_scale=0.75)

lawn_mesh = bpy.data.meshes.new("G_lawn_mesh")
bm = bmesh.new()
bmesh.ops.create_grid(bm, x_segments=30, y_segments=30, size=9.6)
uv_layer = bm.loops.layers.uv.verify()
for v in bm.verts:
    v.co.y += 6.2
    d_path = min(abs(v.co.x), abs(v.co.y - 5.4) + max(0.0, v.co.x + 0.8))
    mound = 0.0
    if v.co.y > 1.3:
        mound = 0.16 * math.sin(v.co.x * 0.48) * math.cos((v.co.y - 5.0) * 0.36)
        if v.co.y > 9.0:
            mound += (v.co.y - 9.0) * 0.11
        if v.co.x > 1.8:
            mound += (v.co.x - 1.8) * 0.05
    fade = min(1.0, max(0.0, (d_path - 1.15) / 1.35))
    v.co.z = -0.025 + mound * fade
for face in bm.faces:
    for loop in face.loops:
        co = loop.vert.co
        loop[uv_layer].uv = (co.x * 0.55, co.y * 0.55)
bm.normal_update()
bm.to_mesh(lawn_mesh)
bm.free()
smooth_mesh(lawn_mesh)
lawn_obj = bpy.data.objects.new("G_lawn", lawn_mesh)
lawn_obj.data.materials.append(MATS["M_lawn"])
link_obj(lawn_obj, root_grp)

add_box("G_gate_step", (2.4, 0.62, 0.11), (0.0, 0.80, 0.055), "M_stone_carved", parent=root_grp, bevel=0.015, uv_scale=0.9)
for sx in (-1.04, 1.04):
    add_box(f"G_door_pillow_{sx}", (0.24, 0.54, 0.32), (sx, 0.66, 0.16), "M_stone_carved", parent=root_grp, bevel=0.025, uv_scale=1.0)

# Grass & moss tufts softening flagstone curb borders (kept clear of finches & cat)
tuft_cards = []
for ty in (1.65, 3.55, 4.85, 6.25, 7.15):
    for tx in (-1.34, 1.34):
        if tx > 0 and 3.0 <= ty <= 4.0:
            continue
        for k in range(3):
            tuft_cards.append((
                (tx + random.uniform(-0.10, 0.10), ty + random.uniform(-0.18, 0.18), 0.08),
                (0.26, 0.18),
                (math.radians(random.uniform(8, 22)), 0, random.uniform(0, 3.14)),
            ))
add_card_cluster("G_curb_tufts", tuft_cards, "M_bush_leaf", (0, 0, 0), parent=root_grp)

# =========================================================================
# 2. YELLOW COURTYARD WALL + TILED EAVES + CRIMSON STUDDED DOORS
# =========================================================================
wall_grp = make_empty("G_gate_wall", parent=root_grp)

add_box("G_wall_L", (4.5, 0.38, 3.35), (-3.15, 0.80, 1.675), "M_wall_yellow", parent=wall_grp, uv_scale=0.32, norm_z=True)
add_box("G_wall_R", (4.5, 0.38, 3.35), (3.15, 0.80, 1.675), "M_wall_yellow", parent=wall_grp, uv_scale=0.32, norm_z=True)
add_box("G_wall_top", (2.1, 0.40, 1.12), (0.0, 0.80, 2.90), "M_wall_yellow", parent=wall_grp, uv_scale=0.35, norm_z=True)
add_box("G_plinth_L", (4.56, 0.46, 0.48), (-3.15, 0.80, 0.24), "M_stone_carved", parent=wall_grp, bevel=0.015, uv_scale=0.7)
add_box("G_plinth_R", (4.56, 0.46, 0.48), (3.15, 0.80, 0.24), "M_stone_carved", parent=wall_grp, bevel=0.015, uv_scale=0.7)
for px in (-4.8, -2.5, -1.25, 1.25, 2.5, 4.8):
    add_box(f"G_pilaster_{px}", (0.22, 0.44, 3.32), (px, 0.80, 1.66), "M_wall_yellow", parent=wall_grp, bevel=0.01, uv_scale=0.32, norm_z=True)

def build_tiled_eave_strip(name, width, depth, loc, tilt_x, tile_count, parent_o):
    eg = make_empty(name, loc=loc, rot=(tilt_x, 0, 0), parent=parent_o)
    add_box(f"{name}_board", (width, depth, 0.09), (0, 0, 0), "M_wood_dark", parent=eg, uv_scale=0.7)
    add_box(f"{name}_base", (width + 0.06, depth + 0.04, 0.06), (0, 0, 0.065), "M_roof_tile", parent=eg, uv_scale=1.2)
    step = width / max(1, tile_count)
    for ti in range(tile_count + 1):
        tx = -width * 0.5 + ti * step
        add_cyl(f"{name}_t_{ti}", 0.042, 0.042, depth + 0.08, 8, (tx, 0, 0.115), "M_roof_tile", rot=(math.pi / 2, 0, 0), parent=eg, uv_scale=1.5)
        add_cyl(f"{name}_cap_{ti}", 0.050, 0.050, 0.024, 10, (tx, -depth * 0.5 - 0.04, 0.105), "M_stone_carved", rot=(math.pi / 2, 0, 0), parent=eg)
    return eg

build_tiled_eave_strip("G_wroof_LF", 4.6, 0.54, (-3.15, 0.58, 3.40), -0.26, 20, wall_grp)
build_tiled_eave_strip("G_wroof_LB", 4.6, 0.54, (-3.15, 1.02, 3.40), 0.26, 20, wall_grp)
build_tiled_eave_strip("G_wroof_RF", 4.6, 0.54, (3.15, 0.58, 3.40), -0.26, 20, wall_grp)
build_tiled_eave_strip("G_wroof_RB", 4.6, 0.54, (3.15, 1.02, 3.40), 0.26, 20, wall_grp)
add_box("G_wridge_L", (4.7, 0.18, 0.22), (-3.15, 0.80, 3.55), "M_roof_tile", parent=wall_grp, bevel=0.02)
add_box("G_wridge_R", (4.7, 0.18, 0.22), (3.15, 0.80, 3.55), "M_roof_tile", parent=wall_grp, bevel=0.02)

build_tiled_eave_strip("G_gate_eave_F", 2.85, 0.92, (0.0, 0.40, 3.55), -0.32, 15, wall_grp)
build_tiled_eave_strip("G_gate_eave_B", 2.85, 0.92, (0.0, 1.20, 3.55), 0.32, 15, wall_grp)
add_box("G_gate_ridge", (2.98, 0.22, 0.24), (0.0, 0.80, 3.78), "M_roof_tile", parent=wall_grp, bevel=0.02)
for sx in (-1.45, 1.45):
    add_box(f"G_ridge_finial_{sx}", (0.18, 0.20, 0.32), (sx, 0.80, 3.92), "M_roof_tile", rot=(0, sx * 0.22, 0), parent=wall_grp, bevel=0.02)
add_box("G_gate_lintel_beam", (2.55, 0.48, 0.20), (0.0, 0.80, 3.36), "M_wood_dark", parent=wall_grp, bevel=0.01)
for bx in (-1.05, -0.52, 0.0, 0.52, 1.05):
    add_box(f"G_gate_bracket_{bx}", (0.12, 0.68, 0.16), (bx, 0.72, 3.24), "M_door_red", parent=wall_grp)

lamp_grp = make_empty("G_gate_lantern", loc=(0.0, 0.36, 2.82), parent=wall_grp)
add_box("Lamp_arm", (0.06, 0.44, 0.06), (0.0, 0.22, 0.28), "M_metal_dark", parent=lamp_grp)
add_cyl("Lamp_cap", 0.20, 0.06, 0.10, 6, (0, 0, 0.16), "M_wood_dark", parent=lamp_grp)
add_cyl("Lamp_core", 0.13, 0.12, 0.24, 6, (0, 0, 0.0), "M_lamp_glow", parent=lamp_grp)
add_cyl("Lamp_base", 0.16, 0.14, 0.06, 6, (0, 0, -0.14), "M_wood_dark", parent=lamp_grp)
for ai in range(6):
    a = ai * math.pi / 3
    add_box(f"Lamp_rib_{ai}", (0.02, 0.02, 0.26), (math.cos(a)*0.135, math.sin(a)*0.135, 0.0), "M_wood_dark", parent=lamp_grp)

add_box("G_frame_L", (0.15, 0.44, 2.42), (-0.93, 0.80, 1.21), "M_door_red", parent=wall_grp, bevel=0.01, norm_z=True)
add_box("G_frame_R", (0.15, 0.44, 2.42), (0.93, 0.80, 1.21), "M_door_red", parent=wall_grp, bevel=0.01, norm_z=True)
add_box("G_frame_top", (2.06, 0.46, 0.18), (0.0, 0.80, 2.44), "M_door_red", parent=wall_grp, bevel=0.01)

def build_door_leaf(name, pivot_loc, yaw_deg, dir_sign, with_sign=False):
    dp = make_empty(name, loc=pivot_loc, rot=(0, 0, math.radians(yaw_deg)), parent=wall_grp)
    cx = dir_sign * 0.425
    add_box(f"{name}_panel", (0.85, 0.075, 2.26), (cx, 0.0, 1.13), "M_door_red", parent=dp, bevel=0.008, uv_scale=0.9, norm_z=True)
    for rx in (0.06, 0.79):
        add_box(f"{name}_st_{rx}", (0.09, 0.105, 2.26), (dir_sign * rx, 0.0, 1.13), "M_door_red", parent=dp, bevel=0.006, norm_z=True)
    for bz in (0.14, 0.76, 1.52, 2.16):
        add_box(f"{name}_rl_{bz}", (0.85, 0.105, 0.10), (cx, 0.0, bz), "M_door_red", parent=dp, bevel=0.006)
    for sz in (0.36, 0.56, 1.72, 1.94):
        for sx in (0.20, 0.425, 0.65):
            add_ellipsoid(f"{name}_stud_{sx}_{sz}", (0.020, 0.011, 0.020), (dir_sign * sx, -0.056, sz), "M_brass", segs=10, rings=6, parent=dp)
    kx = dir_sign * 0.68
    add_cyl(f"{name}_kplate", 0.065, 0.065, 0.018, 12, (kx, -0.055, 1.14), "M_brass", rot=(math.pi / 2, 0, 0), parent=dp)
    add_cyl(f"{name}_kring", 0.054, 0.054, 0.018, 14, (kx, -0.072, 1.07), "M_brass", rot=(math.pi / 2, 0, 0), parent=dp)
    add_box(f"{name}_latch", (0.075, 0.13, 0.68), (dir_sign * 0.78, -0.01, 1.12), "M_wood_dark", parent=dp, bevel=0.005)
    if with_sign:
        add_box("G_sign_noentry", (0.27, 0.022, 0.42), (dir_sign * 0.42, -0.062, 1.48), "M_sign_wood", parent=dp, bevel=0.004, upright_front=True)
    return dp

build_door_leaf("G_door_left", (-0.86, 0.80, 0.08), 8, 1.0, with_sign=True)
build_door_leaf("G_door_right", (0.86, 0.80, 0.08), -68, -1.0, with_sign=False)

# Side & Back walls with architectural pilasters breaking flat monotony
add_box("G_side_wall_L", (0.34, 11.4, 2.75), (-5.4, 6.2, 1.375), "M_wall_yellow", parent=root_grp, uv_scale=0.32, norm_z=True)
add_box("G_side_roof_L", (0.72, 11.6, 0.16), (-5.4, 6.2, 2.82), "M_roof_tile", parent=root_grp, bevel=0.02, uv_scale=0.8)
add_box("G_side_wall_R", (0.34, 11.4, 2.55), (5.4, 6.2, 1.275), "M_wall_grey", parent=root_grp, uv_scale=0.45, norm_z=True)
add_box("G_side_roof_R", (0.68, 11.6, 0.14), (5.4, 6.2, 2.60), "M_roof_tile", parent=root_grp, bevel=0.02, uv_scale=0.8)
add_box("G_back_wall", (11.2, 0.34, 2.25), (0.0, 11.6, 1.125), "M_wall_grey", parent=root_grp, uv_scale=0.45, norm_z=True)
add_box("G_back_roof", (11.4, 0.65, 0.14), (0.0, 11.6, 2.30), "M_roof_tile", parent=root_grp, bevel=0.02, uv_scale=0.8)
for bx in (-3.6, -1.2, 1.2, 3.6):
    add_box(f"G_bpil_{bx}", (0.28, 0.44, 2.26), (bx, 11.55, 1.13), "M_stone_carved", parent=root_grp, bevel=0.015, uv_scale=0.7)
for fx in (-4.4, -3.0, -1.6, -0.2, 1.2, 2.6, 4.0):
    add_cyl(f"G_fpost_{fx}", 0.035, 0.035, 1.45, 8, (fx, 11.05, 0.725), "M_metal_dark", parent=root_grp)
add_box("G_frail_top", (9.6, 0.045, 0.045), (0.0, 11.05, 1.38), "M_metal_dark", parent=root_grp)
add_box("G_frail_mid", (9.6, 0.032, 0.032), (0.0, 11.05, 0.76), "M_metal_dark", parent=root_grp)

# =========================================================================
# 3. BRONZE BELL & TRADITIONAL TIMBER PAVILION (with ribbed roof & full rails)
# =========================================================================
bell_grp = make_empty("G_bell_pavilion", loc=(-2.9, 6.0, 0.0), parent=root_grp)
add_box("G_bell_base_1", (2.35, 2.35, 0.14), (0, 0, 0.07), "M_stone_carved", parent=bell_grp, bevel=0.02, uv_scale=0.75)
add_box("G_bell_base_2", (2.05, 2.05, 0.12), (0, 0, 0.19), "M_stone_carved", parent=bell_grp, bevel=0.02, uv_scale=0.75)
for px in (-0.82, 0.82):
    for py in (-0.82, 0.82):
        add_cyl(f"G_bplinth_{px}_{py}", 0.15, 0.12, 0.18, 14, (px, py, 0.34), "M_stone_carved", parent=bell_grp, smooth=True)
        add_cyl(f"G_bcol_{px}_{py}", 0.088, 0.078, 2.58, 16, (px, py, 1.65), "M_door_red", parent=bell_grp, uv_scale=0.8, smooth=True)
add_box("G_bbeam_main", (1.96, 0.16, 0.20), (0, 0, 2.86), "M_wood_dark", parent=bell_grp, bevel=0.01)
for s in (-0.82, 0.82):
    add_box(f"G_bbeam_x_{s}", (1.92, 0.13, 0.16), (0, s, 2.74), "M_wood_dark", parent=bell_grp, bevel=0.01)
    add_box(f"G_bbeam_y_{s}", (0.13, 1.92, 0.16), (s, 0, 2.74), "M_wood_dark", parent=bell_grp, bevel=0.01)
add_cyl("G_bell_roof_low", 2.05, 1.12, 0.44, 4, (0, 0, 3.12), "M_roof_tile", rot=(0, 0, math.pi / 4), parent=bell_grp, uv_scale=1.1)
add_cyl("G_bell_roof_hi", 1.24, 0.14, 0.68, 4, (0, 0, 3.60), "M_roof_tile", rot=(0, 0, math.pi / 4), parent=bell_grp, uv_scale=1.1)
for ai in range(4):
    ang = ai * math.pi / 2 + math.pi / 4
    add_box(f"G_bhip_{ai}", (0.10, 1.85, 0.11), (math.cos(ang)*0.76, math.sin(ang)*0.76, 3.36), "M_roof_tile", rot=(-0.46, 0, ang - math.pi / 2), parent=bell_grp)
    # Upturned eave corner horn
    add_box(f"G_bhorn_{ai}", (0.12, 0.28, 0.10), (math.cos(ang)*1.44, math.sin(ang)*1.44, 2.98), "M_roof_tile", rot=(0.25, 0, ang - math.pi / 2), parent=bell_grp, bevel=0.015)
add_cyl("G_bell_finial", 0.14, 0.03, 0.34, 12, (0, 0, 4.06), "M_bronze", parent=bell_grp, smooth=True)

bell_pivot = make_empty("G_bronze_bell", loc=(0, 0, 2.76), parent=bell_grp)
add_cyl("G_bell_hook", 0.055, 0.055, 0.42, 8, (0, 0, -0.21), "M_bronze", parent=bell_pivot, smooth=True)
add_cyl("G_bell_dragon_loop", 0.16, 0.12, 0.16, 14, (0, 0, -0.44), "M_bronze", parent=bell_pivot, smooth=True)
add_cyl("G_bell_shoulder", 0.32, 0.18, 0.22, 24, (0, 0, -0.58), "M_bronze", parent=bell_pivot, smooth=True)
add_cyl("G_bell_body", 0.43, 0.32, 0.88, 24, (0, 0, -1.06), "M_bronze", parent=bell_pivot, uv_scale=1.2, smooth=True)
for bz, br in ((-0.78, 0.365), (-1.12, 0.415), (-1.42, 0.455)):
    add_cyl(f"G_bell_band_{bz}", br, br, 0.045, 24, (0, 0, bz), "M_brass", parent=bell_pivot, smooth=True)
add_cyl("G_bell_lip", 0.50, 0.43, 0.18, 24, (0, 0, -1.56), "M_bronze", parent=bell_pivot, smooth=True)

add_cyl("G_bell_striker", 0.068, 0.068, 1.02, 12, (0.76, 0, 1.42), "M_wood_dark", rot=(0, math.pi / 2, 0), parent=bell_grp, smooth=True)
add_cyl("G_bell_rope_1", 0.014, 0.014, 1.32, 6, (0.52, 0, 2.08), "M_metal_dark", parent=bell_grp)
add_cyl("G_bell_rope_2", 0.014, 0.014, 1.32, 6, (1.00, 0, 2.08), "M_metal_dark", parent=bell_grp)

rail_r = 0.82
for a_i in range(8):
    ang = a_i * math.pi / 4
    ang2 = (a_i + 1) * math.pi / 4
    x1, y1 = math.cos(ang) * rail_r, math.sin(ang) * rail_r
    x2, y2 = math.cos(ang2) * rail_r, math.sin(ang2) * rail_r
    add_cyl(f"G_brail_{a_i}", 0.020, 0.020, 0.68, 6, (x1, y1, 0.58), "M_metal_dark", parent=bell_grp)
    mx, my = (x1 + x2) * 0.5, (y1 + y2) * 0.5
    seg_len = math.hypot(x2 - x1, y2 - y1) + 0.02
    seg_ang = math.atan2(y2 - y1, x2 - x1)
    add_box(f"G_brail_top_{a_i}", (seg_len, 0.032, 0.032), (mx, my, 0.90), "M_metal_dark", rot=(0, 0, seg_ang), parent=bell_grp)
    add_box(f"G_brail_mid_{a_i}", (seg_len, 0.022, 0.022), (mx, my, 0.56), "M_metal_dark", rot=(0, 0, seg_ang), parent=bell_grp)

# =========================================================================
# 4. CARVED STONE WATER TROUGH
# =========================================================================
trough_grp = make_empty("G_stone_trough", loc=(1.55, 5.65, 0.0), rot=(0, 0, math.radians(-12)), parent=root_grp)
add_box("G_trough_foot1", (0.30, 0.58, 0.24), (-0.44, 0, 0.12), "M_stone_carved", parent=trough_grp, bevel=0.025, uv_scale=1.0)
add_box("G_trough_foot2", (0.30, 0.58, 0.24), (0.44, 0, 0.12), "M_stone_carved", parent=trough_grp, bevel=0.025, uv_scale=1.0)
add_box("G_trough_base", (1.36, 0.72, 0.12), (0, 0, 0.28), "M_stone_carved", parent=trough_grp, bevel=0.03, uv_scale=1.0)
add_box("G_trough_wF", (1.42, 0.10, 0.32), (0, -0.33, 0.48), "M_stone_carved", parent=trough_grp, bevel=0.02, uv_scale=1.0)
add_box("G_trough_wB", (1.42, 0.10, 0.32), (0, 0.33, 0.48), "M_stone_carved", parent=trough_grp, bevel=0.02, uv_scale=1.0)
add_box("G_trough_wL", (0.10, 0.76, 0.32), (-0.66, 0, 0.48), "M_stone_carved", parent=trough_grp, bevel=0.02, uv_scale=1.0)
add_box("G_trough_wR", (0.10, 0.76, 0.32), (0.66, 0, 0.48), "M_stone_carved", parent=trough_grp, bevel=0.02, uv_scale=1.0)
add_box("G_trough_water", (1.22, 0.56, 0.03), (0, 0, 0.56), "M_water", parent=trough_grp)

# =========================================================================
# 5. CONTINUOUS ANCIENT PINE TREES & LUSH SHRUBS
# =========================================================================
def build_pine(name, loc, scale=1.0, lean_x=0.35, lean_y=-0.20):
    grp = make_empty(name, loc=loc, parent=root_grp)
    trunk_pts = [
        (Vector((0.0, 0.0, -0.05)), 0.28 * scale),
        (Vector((lean_x * 0.10 * scale, lean_y * 0.10 * scale, 0.55 * scale)), 0.21 * scale),
        (Vector((lean_x * 0.35 * scale, lean_y * 0.25 * scale, 1.35 * scale)), 0.175 * scale),
        (Vector((lean_x * 0.75 * scale, lean_y * 0.55 * scale, 2.25 * scale)), 0.14 * scale),
        (Vector((lean_x * 1.15 * scale, lean_y * 0.85 * scale, 3.10 * scale)), 0.10 * scale),
        (Vector((lean_x * 1.35 * scale, lean_y * 1.00 * scale, 3.85 * scale)), 0.06 * scale),
    ]
    add_curved_tube(f"{name}_trunk", trunk_pts, 10, "M_bark", parent=grp)

    bough_specs = [
        (trunk_pts[3][0], Vector((1.20 * scale, -0.85 * scale, 0.22 * scale)), 0.078 * scale),
        (trunk_pts[3][0], Vector((-1.10 * scale, 0.40 * scale, 0.32 * scale)), 0.072 * scale),
        (trunk_pts[4][0], Vector((0.85 * scale, 0.85 * scale, 0.34 * scale)), 0.062 * scale),
        (trunk_pts[4][0], Vector((-0.90 * scale, -0.55 * scale, 0.26 * scale)), 0.060 * scale),
        (trunk_pts[5][0], Vector((0.15 * scale, 0.12 * scale, 0.45 * scale)), 0.048 * scale),
    ]
    cards = []
    for bi, (start, delta, r0) in enumerate(bough_specs):
        mid = start + delta * 0.52 + Vector((0, 0, -0.08 * scale))
        end = start + delta
        add_curved_tube(f"{name}_bough_{bi}", [(start, r0), (mid, r0 * 0.68), (end, r0 * 0.32)], 7, "M_bark", parent=grp)
        for anchor, rad_s in ((end, 1.0), (mid * 0.35 + end * 0.65, 0.82)):
            for ci in range(7):
                ang = ci * (math.pi * 2 / 7) + random.uniform(-0.25, 0.25)
                rad = random.uniform(0.05, 0.45) * scale * rad_s
                cpos = anchor + Vector((math.cos(ang) * rad, math.sin(ang) * rad, random.uniform(-0.15, 0.22) * scale))
                cw = random.uniform(0.95, 1.45) * scale * rad_s
                ch = random.uniform(0.58, 0.85) * scale * rad_s
                cards.append((cpos, (cw, ch), (math.radians(random.uniform(55, 84)), random.uniform(-0.22, 0.22), ang)))
                if ci % 2 == 0:
                    cards.append((cpos, (cw * 0.85, ch * 0.72), (math.radians(random.uniform(12, 34)), random.uniform(-0.18, 0.18), ang + 1.1)))
    add_card_cluster(f"{name}_needles", cards, "M_pine_needle", (0, 0, 0), parent=grp)
    return grp

build_pine("G_pine_1", (2.6, 8.2, 0.0), scale=1.18, lean_x=-0.55, lean_y=-0.35)
build_pine("G_pine_2", (-3.8, 9.2, 0.0), scale=1.08, lean_x=0.45, lean_y=-0.25)
build_pine("G_pine_outer_L", (-3.6, -0.5, 0.0), scale=0.92, lean_x=0.35, lean_y=0.15)


def build_shrub(name, loc, scale=1.0):
    g = make_empty(name, loc=loc, parent=root_grp)
    cards = []
    for i in range(18):
        ang = i * (math.pi * 2 / 9) + random.uniform(-0.28, 0.28)
        r = random.uniform(0.05, 0.44) * scale
        z = random.uniform(0.18, 0.48) * scale
        w = random.uniform(0.45, 0.72) * scale
        h = random.uniform(0.38, 0.58) * scale
        tilt = math.radians(random.uniform(14, 48))
        cards.append(((math.cos(ang) * r, math.sin(ang) * r, z), (w, h), (tilt, random.uniform(-0.2, 0.2), ang)))
    add_card_cluster(f"{name}_leaves", cards, "M_bush_leaf", (0, 0, 0), parent=g)
    return g

build_shrub("G_bush_1", (-1.62, 2.52, 0.0), scale=1.02)
build_shrub("G_bush_2", (2.48, 4.22, 0.0), scale=1.08)
build_shrub("G_bush_3", (1.95, 0.15, 0.0), scale=0.95)
build_shrub("G_bush_4", (-2.25, 0.10, 0.0), scale=0.92)
build_shrub("G_bush_5", (-4.25, 4.10, 0.0), scale=1.10)
build_shrub("G_bush_6", (4.35, 10.6, 0.0), scale=1.25)
build_shrub("G_bush_7", (-0.55, 10.7, 0.0), scale=1.15)

# =========================================================================
# 6–8. ANIMALS REMOVED (pending user selection from 3-view turnaround sheets)
# =========================================================================

# =========================================================================
# 9. CHEAP COBALT-BLUE & MAGENTA-PINK PLASTIC BIRD CAGES
# =========================================================================
def build_plastic_cage(name, loc, mat_key, yaw_deg=0.0, door_open_deg=0.0, parent=root_grp):
    g = make_empty(name, loc=loc, rot=(0, 0, math.radians(yaw_deg)), parent=parent)
    w, d, h = 0.30, 0.21, 0.22
    add_box(f"{name}_tray", (w, d, 0.055), (0, 0, 0.0275), mat_key, parent=g, bevel=0.008)
    add_box(f"{name}_lip", (w + 0.018, d + 0.018, 0.012), (0, 0, 0.055), mat_key, parent=g)
    add_box(f"{name}_top", (w, d, 0.016), (0, 0, h), mat_key, parent=g)
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_box(f"{name}_p_{sx}_{sy}", (0.012, 0.012, h - 0.04), (sx*(w/2-0.006), sy*(d/2-0.006), h/2 + 0.02), mat_key, parent=g)
    for bx in (-0.11, -0.073, -0.036, 0.0, 0.036, 0.073, 0.11):
        add_box(f"{name}_bf_{bx}", (0.005, 0.005, h - 0.06), (bx, d/2 - 0.006, h/2 + 0.022), mat_key, parent=g)
        if abs(bx) > 0.055 or door_open_deg == 0.0:
            add_box(f"{name}_bb_{bx}", (0.005, 0.005, h - 0.06), (bx, -d/2 + 0.006, h/2 + 0.022), mat_key, parent=g)
    for by in (-0.065, -0.022, 0.022, 0.065):
        add_box(f"{name}_bsL_{by}", (0.005, 0.005, h - 0.06), (-w/2 + 0.006, by, h/2 + 0.022), mat_key, parent=g)
        add_box(f"{name}_bsR_{by}", (0.005, 0.005, h - 0.06), (w/2 - 0.006, by, h/2 + 0.022), mat_key, parent=g)
    add_box(f"{name}_mid", (w, d, 0.006), (0, 0, h * 0.58), mat_key, parent=g)
    add_cyl(f"{name}_perch", 0.006, 0.006, d - 0.03, 6, (0, 0, 0.105), "M_sign_wood", rot=(math.pi / 2, 0, 0), parent=g)
    add_box(f"{name}_handle", (0.10, 0.012, 0.010), (0, 0, h + 0.026), mat_key, parent=g)
    door_piv = make_empty(f"{name}_door", loc=(0, -d/2 + 0.006, 0.155), rot=(math.radians(door_open_deg), 0, 0), parent=g)
    add_box(f"{name}_door_frame", (0.105, 0.008, 0.09), (0, 0, -0.045), mat_key, parent=door_piv)
    return g

cages_grp = make_empty("G_cages", parent=root_grp)
cage_layout = [
    (-0.76, 2.75, "M_cage_blue", 6, 115, 0.0),
    (-0.38, 2.78, "M_cage_pink", -4, 125, 0.0),
    (-0.38, 2.78, "M_cage_blue", 2, 95, 0.225),
    (0.42, 2.86, "M_cage_blue", 5, 100, 0.0),
    (0.80, 2.84, "M_cage_pink", -6, 130, 0.0),
    (-1.20, 4.10, "M_cage_pink", 12, 95, 0.0),
    (-0.82, 4.18, "M_cage_blue", -3, 110, 0.0),
    (-1.58, 4.38, "M_cage_blue", 18, 80, 0.0),
    (0.74, 4.40, "M_cage_pink", -8, 120, 0.0),
    (1.12, 4.36, "M_cage_blue", 4, 90, 0.0),
    (1.12, 4.36, "M_cage_pink", -5, 105, 0.225),
    (-1.68, 6.40, "M_cage_pink", 8, 105, 0.0),
    (-1.30, 6.48, "M_cage_blue", -6, 115, 0.0),
    (-0.92, 6.42, "M_cage_pink", 4, 120, 0.0),
]
for idx, (cx, cy, mk, yaw, op, cz) in enumerate(cage_layout):
    build_plastic_cage(f"Cage_{idx+1}", (cx, cy, cz), mk, yaw_deg=yaw, door_open_deg=op, parent=cages_grp)

# =========================================================================
# 10. NIGHT RESCUE KIT
# =========================================================================
kit_grp = make_empty("G_night_rescue_kit", loc=(1.15, 1.95, 0.0), rot=(0, 0, math.radians(-18)), parent=root_grp)
add_box("Kit_incubator_box", (0.46, 0.32, 0.30), (0, 0, 0.15), "M_box_cardboard", parent=kit_grp, bevel=0.01, uv_scale=1.2)
add_box("Kit_note_pad", (0.20, 0.26, 0.012), (0.04, 0.02, 0.306), "M_sign_wood", rot=(0, 0, 0.22), parent=kit_grp)
build_plastic_cage("Kit_drift_cage", (-0.42, 0.06, 0.0), "M_cage_blue", yaw_deg=28, door_open_deg=45, parent=kit_grp)

# =========================================================================
# EXPORT GLB & GZIP
# =========================================================================
os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=OUT_GLB,
    export_format="GLB",
    export_yup=True,
    export_apply=True,
    export_materials="EXPORT",
)
with open(OUT_GLB, "rb") as f_in:
    raw = f_in.read()
with gzip.open(OUT_GZ, "wb", compresslevel=9) as f_out:
    f_out.write(raw)

print(f"Exported V4 GLB: {len(raw):,} bytes -> GZ: {os.path.getsize(OUT_GZ):,} bytes")
