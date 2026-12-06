"""Palette harmony and deterministic board layout helpers."""
import math

def harmony_hues(base, mode="analogous", spread=28):
    offsets={"complementary":[0,180],"split":[0,150,210],"analogous":[-spread,0,spread],"triadic":[0,120,240],"tetradic":[0,90,180,270],"square":[0,90,180,270]}
    return [(base+v)%360 for v in offsets.get(mode,offsets["analogous"])]

def palette_score(colors):
    if len(colors)<2:return {"spread":0.0,"count":len(colors)}
    spread=sum(abs(((colors[(i+1)%len(colors)]-colors[i]+180)%360)-180) for i in range(len(colors)))/len(colors)
    return {"spread":round(spread,4),"count":len(colors)}

def moodboard_layout(items, width=1200, gap=18, columns=4):
    if width<=0 or gap<0 or columns<1:raise ValueError("Invalid layout dimensions")
    cell=(width-gap*(columns-1))/columns
    return [{"id":item.get("id",str(i)),"x":(i%columns)*(cell+gap),"y":(i//columns)*(cell+gap),"width":cell,"height":cell*0.82} for i,item in enumerate(items)]
