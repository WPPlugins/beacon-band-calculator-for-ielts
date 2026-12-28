<?php
/**
 * Plugin Name: Beacon Band Calculator and Target Planner for IELTS
 * Description: Add a band calculator and target planner to any lesson. Includes a block and a shortcode.
 * Version: 0.1.1
 * Author: IELTSBeacon
 * Author URI: https://ieltsbeacon.com/
 * Requires at least: 6.3
 * Requires PHP: 7.4
 * License: GPL-2.0-or-later
 * License URI: https://www.gnu.org/licenses/old-licenses/gpl-2.0.html
 * Text Domain: beacon-band-calculator-for-ielts
 */
defined( 'ABSPATH' ) || exit;

function ibbp_valid_target( $value, $fallback ) {
    if ( ! is_numeric( $value ) ) {
        return $fallback;
    }
    $value = (float) $value;
    return $value >= 0 && $value <= 9 && floor( $value * 2 ) === $value * 2 ? $value : $fallback;
}

function ibbp_render( $attributes ) {
    $attributes = shortcode_atts( array( 'target' => 7, 'minimum' => 0, 'credit' => false ), $attributes );
    $target = ibbp_valid_target( $attributes['target'], 7 );
    $floor  = ibbp_valid_target( $attributes['minimum'], 0 );
    $credit = true === $attributes['credit'] || 'yes' === $attributes['credit'];
    wp_enqueue_script( 'ibbp-app' );
    return sprintf(
        '<beacon-band-planner data-surface="wordpress" data-target="%1$s" data-floor="%2$s" data-credit="%3$s"><noscript>%4$s</noscript></beacon-band-planner>',
        esc_attr( $target ), esc_attr( $floor ), $credit ? 'yes' : 'no',
        esc_html__( 'Turn on JavaScript to use the band calculator and target planner.', 'beacon-band-calculator-for-ielts' )
    );
}

function ibbp_register() {
    $url = plugin_dir_url( __FILE__ );
    wp_register_style( 'ibbp-tool', $url . 'style.css', array(), '0.1.1' );
    wp_register_script( 'ibbp-math', $url . 'scores.js', array(), '0.1.1', true );
    wp_register_script( 'ibbp-app', $url . 'app.js', array( 'ibbp-math' ), '0.1.1', true );
    wp_register_script( 'ibbp-editor', $url . 'editor.js', array( 'wp-blocks', 'wp-element', 'wp-components', 'wp-block-editor', 'wp-i18n' ), '0.1.1', true );
    register_block_type( __DIR__, array( 'render_callback' => 'ibbp_render' ) );
    add_shortcode( 'beacon_band_planner', 'ibbp_render' );
}
add_action( 'init', 'ibbp_register' );
// The shortcode can appear in widgets and templates after the document head has printed.
add_action( 'wp_enqueue_scripts', static function () { wp_enqueue_style( 'ibbp-tool' ); } );
