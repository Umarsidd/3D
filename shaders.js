// Custom GLSL Shaders for Particle System

export const vertexShader = `
    uniform float u_time;
    uniform float u_expansionFactor;
    uniform vec3 u_handPosition;
    uniform float u_handInfluence;
    
    attribute float a_templateID;
    attribute vec3 a_velocity;
    attribute float a_lifespan;
    attribute float a_size;
    
    varying float v_templateID;
    varying float v_lifespan;
    varying vec3 v_position;
    
    void main() {
        v_templateID = a_templateID;
        v_lifespan = a_lifespan;
        
        // Update position based on velocity and time
        vec3 currentPosition = position + a_velocity * u_time * 0.5;
        
        // Add some orbital motion
        float angle = u_time * 0.3 + length(position) * 2.0;
        currentPosition.x += sin(angle) * 0.1;
        currentPosition.y += cos(angle * 0.7) * 0.1;
        currentPosition.z += sin(angle * 0.5) * 0.1;
        
        // Hand influence - repel or attract particles
        vec3 toHand = u_handPosition - currentPosition;
        float dist = length(toHand);
        if (dist < 5.0 && u_handInfluence > 0.5) {
            // Repel particles when hand is close
            currentPosition -= normalize(toHand) * (5.0 - dist) * 0.2;
        }
        
        v_position = currentPosition;
        
        // Calculate size with expansion factor
        float size = a_size * u_expansionFactor;
        
        // Fade out particles based on lifespan
        size *= v_lifespan;
        
        // Calculate point size with perspective
        vec4 mvPosition = modelViewMatrix * vec4(currentPosition, 1.0);
        gl_PointSize = size * (300.0 / -mvPosition.z);
        
        gl_Position = projectionMatrix * mvPosition;
    }
`;

export const fragmentShader = `
    uniform float u_time;
    uniform vec3 u_colorShift;
    
    varying float v_templateID;
    varying float v_lifespan;
    varying vec3 v_position;
    
    // SDF (Signed Distance Function) for a heart shape
    float sdHeart(vec2 p) {
        p.x = abs(p.x);
        
        if (p.y + p.x > 1.0) {
            return sqrt(dot(p - vec2(0.25, 0.75), p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0;
        }
        
        return sqrt(min(dot(p - vec2(0.5, 1.0), p - vec2(0.5, 1.0)),
                       dot(p - vec2(0.0, 0.1), p - vec2(0.0, 0.1)))) * sign(p.y - p.x * p.x - 0.5);
    }
    
    // SDF for a flower (6-petal)
    float sdFlower(vec2 p, float n) {
        float a = atan(p.y, p.x) + u_time * 0.5;
        float r = length(p);
        float angle = 6.28318 / n;
        return r - 0.4 - 0.2 * cos(a * n);
    }
    
    // SDF for Saturn (circle with ring)
    float sdSaturn(vec2 p) {
        float circle = length(p) - 0.3;
        
        // Ring
        float ring = abs(length(p) - 0.5) - 0.08;
        
        // Only show ring in certain y range
        if (abs(p.y) < 0.15) {
            ring = abs(length(p) - 0.5) - 0.08;
        } else {
            ring = 10.0; // Far away
        }
        
        return min(circle, ring);
    }
    
    // SDF for a star
    float sdStar(vec2 p, float n) {
        float an = 3.141593 / n;
        float en = 3.141593 / 3.0;
        vec2 acs = vec2(cos(an), sin(an));
        vec2 ecs = vec2(cos(en), sin(en));
        
        float bn = mod(atan(p.y, p.x), 2.0 * an) - an;
        p = length(p) * vec2(cos(bn), abs(sin(bn)));
        p -= acs * 0.4;
        p += ecs * clamp(-dot(p, ecs), 0.0, 0.4 * acs.y / ecs.y);
        return length(p) * sign(p.x);
    }
    
    void main() {
        // Normalized coordinate within the particle's point
        vec2 uv = gl_PointCoord * 2.0 - 1.0;
        
        float alpha = 0.0;
        vec3 color = vec3(1.0);
        
        // Template 0: Default circles/spheres
        if (v_templateID < 0.5) {
            float dist = length(uv);
            alpha = 1.0 - smoothstep(0.4, 1.0, dist);
            color = vec3(0.4, 0.6, 1.0) + u_colorShift * 0.5;
            
            // Add glow
            alpha += (1.0 - smoothstep(0.0, 1.0, dist)) * 0.3;
        }
        // Template 1: Hearts
        else if (v_templateID < 1.5) {
            float d = sdHeart(uv * 1.5);
            alpha = 1.0 - smoothstep(0.0, 0.1, d);
            color = vec3(1.0, 0.2, 0.5) + u_colorShift * 0.3;
            
            // Add shimmer
            color += vec3(0.3) * sin(u_time * 2.0 + v_position.x * 10.0);
        }
        // Template 2: Saturn
        else if (v_templateID < 2.5) {
            float d = sdSaturn(uv);
            alpha = 1.0 - smoothstep(0.0, 0.05, d);
            color = vec3(1.0, 0.9, 0.3) + u_colorShift * 0.3;
            
            // Add bands to the planet
            if (length(uv) < 0.3) {
                color *= 0.9 + 0.1 * sin(uv.y * 20.0);
            }
        }
        // Template 3: Flowers
        else if (v_templateID < 3.5) {
            float d = sdFlower(uv, 6.0);
            alpha = 1.0 - smoothstep(0.0, 0.1, d);
            color = vec3(1.0, 0.5, 0.8) + u_colorShift * 0.3;
            
            // Petal gradient
            float angle = atan(uv.y, uv.x);
            color *= 0.8 + 0.2 * sin(angle * 6.0);
        }
        // Template 4: Stars
        else {
            float d = sdStar(uv, 5.0);
            alpha = 1.0 - smoothstep(0.0, 0.05, d);
            color = vec3(1.0, 1.0, 0.5) + u_colorShift * 0.3;
            
            // Twinkle effect
            alpha *= 0.8 + 0.2 * sin(u_time * 3.0 + v_position.x * 20.0);
        }
        
        // Apply lifespan fade
        alpha *= v_lifespan;
        
        // Discard fully transparent fragments
        if (alpha < 0.01) discard;
        
        gl_FragColor = vec4(color, alpha);
    }
`;
