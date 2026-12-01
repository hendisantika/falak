/* Shader GLSL untuk peta hilal & gerhana matahari (port dari hijriah/components/app/webgl). */

export const VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;
void main()
{
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
    gl_Position = projectionMatrix * mvPosition;
}`;

export const HILAL_FRAGMENT_SHADER = /* glsl */ `
const int orde = 4;
uniform float SHa[orde];
uniform float SDec[orde];
uniform float MHa[orde];
uniform float MDec[orde];
uniform float EqTime[orde];
uniform float hp;
uniform float eot;
uniform float elongation; // derajat
uniform float altitude; // derajat
uniform sampler2D txtr;

varying vec2 vUv;
const float pi = 3.14159;
const float R2D = 57.29578;
const float ER = 0.02;

struct horizon {
    float alt;
    float az;
};

horizon fAltAz(float h, float d, float lat){
    return horizon(asin(sin(lat)*sin(d) + cos(lat)*cos(d)*cos(h)),
        atan(sin(h), cos(h) * sin(lat) - (sin(d) / cos(d)) * cos(lat)));
}

float horner(float t, float c[orde]){    
    int i = c.length() - 1;
    float res = c[i];
    while(i > 0){
        i--;
        res = res*t + c[i];
    }
    return res;
}

void main(void){
    vec2 position = -1.0 + 2.0 * vUv;
    float lat = radians(position.y * 90.0);
    float lng = radians(-position.x * 180.0);
    vec3 color = texture2D(txtr, vUv).rgb;
    
    float t = lng/(2.0*pi);
    t = t - horner(t, EqTime);
    float delta = horner(t, SDec);
    float cosHa = (-0.014538081 - sin(lat)*sin(delta))/(cos(lat)*cos(delta));
    float fac = 0.2;
    if(cosHa > -1.0 && cosHa < 1.0){ // ada terbenam
        float ha = acos(cosHa);
        t = t + ha/(2.0 * pi);

        float sHa = horner(t, SHa);
        float sDec = horner(t, SDec);
        float mHa = horner(t, MHa);
        float mDec = horner(t, MDec);
        
        horizon sun = fAltAz(sHa-lng, sDec, lat);
        horizon moon = fAltAz(mHa-lng, mDec, lat);

        moon.alt = moon.alt - hp*cos(moon.alt) + 0.00989;
        sun.alt = sun.alt + 0.0145;

        float alt = (moon.alt - sun.alt) * R2D;
        float cosElo = sin(sun.alt)*sin(moon.alt) + cos(sun.alt)*cos(moon.alt) * cos(sun.az - moon.az);
        float elo = acos(cosElo) * R2D;

        if(alt > altitude && abs(elo-elongation) < ER * 0.5){
            gl_FragColor = vec4(0.0, 1.0, 0.0, 1.0 );
        }else if(alt >= 0.0 && fract(alt) < ER){
            gl_FragColor = vec4(0.8, 0.8, 0.0, 1.0 );
        }else if(alt > altitude && elo > elongation) {
            gl_FragColor = vec4(color.x, color.y, color.z, 1.0 );
        }else if(alt > 0.0){
            gl_FragColor = vec4(color.x, color.y * 0.5, color.z * 0.5, 1.0 );
        }else{
            fac = 0.3;
            gl_FragColor = vec4(color.x * fac, color.y * fac, color.z * fac, 1.0 );
        }
    }else{
        gl_FragColor = vec4(color.x * fac, color.y * fac, color.z * fac, 1.0 );
    }
}`;

export const SOLAR_ECLIPSE_FRAGMENT_SHADER = /* glsl */ `
uniform float esq;
uniform float mu;
uniform float x;
uniform float y;
uniform float cosd;
uniform float sind;
uniform float l1;
uniform float l2;
uniform float tanf1;
uniform float tanf2;
uniform int isAe;
uniform sampler2D txtr;
varying vec2 vUv;

void main(void){
    vec2 position = -1.0 + 2.0 * vUv;
    float lat = radians(position.y * 90.0);
    float lng = radians(position.x * 180.0);
    vec2 pos = vec2(vUv.x, vUv.y);
    if(isAe == 1){
        float r = sqrt(position.y*position.y+position.x*position.x);
        lat = radians(90.0 - 180.0*r);    
        lng = atan(position.y,position.x);        
        pos.x = lng / 3.14159 / 2.0 + 0.5;
        pos.y = 1.0 - r;
    }
    
    float cosLat = cos(lat);
    float sinLat = sin(lat);
    float theta = mu + lng;
    float C = 1.0 / sqrt(1.0 - esq * sinLat * sinLat);
    float S = (1.0 - esq) * C;
    float xi = C * cosLat * sin(theta);
    float eta = S * sinLat * cosd - C * cosLat * sind * cos(theta);
    float zeta = S * sinLat * sind + C * cosLat * cosd * cos(theta);
    float u = x - xi;
    float v = y - eta;
    float m = sqrt(u * u + v * v);
    float L1 = l1 - zeta * tanf1;
    float L2 = l2 - zeta * tanf2;
    vec3 color = texture2D(txtr, pos).rgb;
    if (zeta < 0.0){
        float fac = 0.4;
        gl_FragColor = vec4(color.x * fac, color.y * fac, color.z * fac, 1.0 );
    } else if (L2 < 0.0 && m < -L2 && zeta > 0.0){
        gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0 );
    } else if (L2 > 0.0 && m < L2 && zeta > 0.0){
        gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0 );
    } else if (m < L1 && zeta > 0.0){
        float f = 0.7 - 0.0 * (L1 - m) / L1;
        gl_FragColor = vec4(color.x * f, color.y * f, color.z * f, 1.0 );
    } else{
        gl_FragColor = vec4( color.x, color.y, color.z, 1.0 );
    }
}`;
